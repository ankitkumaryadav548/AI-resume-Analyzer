import { useState, useEffect, useRef } from 'react';
import { useLocation, useParams, useNavigate } from 'react-router-dom';
import axios from '../api/axios';
import { motion, AnimatePresence } from 'framer-motion';
import { FaMicrophone, FaPaperPlane, FaRobot, FaUser, FaStopCircle, FaVolumeUp } from 'react-icons/fa';

const Interview = () => {
    const { sessionId } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    
    const [currentQuestion, setCurrentQuestion] = useState(location.state?.nextQuestion || null);
    const [role, setRole] = useState(location.state?.role || 'Candidate');
    
    const [messages, setMessages] = useState([]);
    const [inputText, setInputText] = useState('');
    const [isRecording, setIsRecording] = useState(false);
    const [loading, setLoading] = useState(false);
    const [interviewStarted, setInterviewStarted] = useState(false);
    
    const messagesEndRef = useRef(null);
    
    // Web Speech API references
    const recognitionRef = useRef(null);
    const synthRef = useRef(window.speechSynthesis);
    const silenceTimerRef = useRef(null);
    const latestInputRef = useRef(''); // Added to fix stale closure in setTimeout

    useEffect(() => {
        if (currentQuestion && messages.length === 0 && interviewStarted) {
            const initialMsg = { 
                id: 'q_' + currentQuestion.id, 
                sender: 'ai', 
                text: currentQuestion.text 
            };
            setMessages([initialMsg]);
            // Speak initial question then start recording
            speak(currentQuestion.text, () => {
                console.log('Initial question spoken, starting recording...');
                startRecording();
            });
        }
    }, [interviewStarted, currentQuestion]);

    // Function to reset the 4-second silence timer
    const resetSilenceTimer = () => {
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        
        silenceTimerRef.current = setTimeout(() => {
            // Check if there is actual content to submit
            if (latestInputRef.current.trim() || inputText.trim()) {
                console.log('4s Silence/Inactivity detected, auto-submitting...');
                const submitBtn = document.getElementById('submit-answer-btn');
                if (submitBtn && !submitBtn.disabled) {
                    submitBtn.click();
                }
            }
        }, 4000); // 4 seconds as requested
    };

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, loading]);

    // Initialize Speech Recognition
    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            recognitionRef.current = new SpeechRecognition();
            recognitionRef.current.continuous = true;
            recognitionRef.current.interimResults = true;
            
            recognitionRef.current.onresult = (event) => {
                let finalTranscript = '';
                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    if (event.results[i].isFinal) {
                        finalTranscript += event.results[i][0].transcript;
                    }
                }
                
                if (finalTranscript) {
                    const newText = latestInputRef.current + ' ' + finalTranscript.trim();
                    latestInputRef.current = newText;
                    setInputText(newText);
                    // Reset timer on every speech result
                    resetSilenceTimer();
                }
            };
        }

        // Preload voices
        if (window.speechSynthesis) {
            window.speechSynthesis.getVoices();
        }

        return () => {
            if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        };
    }, []);

    const speak = (text, callback = null) => {
        if (!synthRef.current) return;
        
        console.log('AI speaking:', text);
        synthRef.current.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        
        const setVoiceAndSpeak = () => {
            const availableVoices = synthRef.current.getVoices();
            const engVoice = availableVoices.find(v => v.lang.startsWith('en') && v.name.includes('Google')) || 
                             availableVoices.find(v => v.lang.startsWith('en')) || 
                             availableVoices[0];
            
            if (engVoice) utterance.voice = engVoice;
            utterance.rate = 1.0;
            utterance.pitch = 1;

            utterance.onend = () => {
                if (callback) callback();
            };
            
            synthRef.current.speak(utterance);
        };

        const voices = synthRef.current.getVoices();
        if (voices.length === 0) {
            synthRef.current.onvoiceschanged = () => {
                setVoiceAndSpeak();
                synthRef.current.onvoiceschanged = null;
            };
        } else {
            setVoiceAndSpeak();
        }
    };

    const startRecording = () => {
        if (!recognitionRef.current) return;
        try {
            recognitionRef.current.start();
            setIsRecording(true);
        } catch (err) {
            console.error('Recognition already started or blocked:', err);
        }
    };

    const stopRecording = () => {
        if (!recognitionRef.current) return;
        recognitionRef.current.stop();
        setIsRecording(false);
    };

    const toggleRecording = () => {
        if (!recognitionRef.current) {
            alert('Speech recognition is not supported in your browser. Please use Chrome.');
            return;
        }

        if (isRecording) {
            stopRecording();
        } else {
            startRecording();
        }
    };

    const handleSubmit = async (e) => {
        if (e) e.preventDefault();
        if (!inputText.trim()) return;

        // Clear any pending silence timer
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);

        if (isRecording) {
            stopRecording();
        }

        const userMsg = { id: Date.now(), sender: 'user', text: inputText };
        setMessages(prev => [...prev, userMsg]);
        setInputText('');
        setLoading(true);

        try {
            const res = await axios.post('/interview/answer', {
                sessionId,
                questionId: currentQuestion.id,
                userAnswer: userMsg.text
            });

            const { evaluation, isComplete, nextQuestion } = res.data;

            // 1. Show AI Feedback Message first
            const feedbackMsg = { 
                id: 'f_' + Date.now(), 
                sender: 'ai', 
                text: evaluation.feedbackMessage || "I've noted your answer." 
            };
            setMessages(prev => [...prev, feedbackMsg]);
            
            // 2. Speak the feedback
            speak(feedbackMsg.text, () => {
                if (isComplete) {
                    navigate(`/report/${sessionId}`);
                } else {
                    // 3. After feedback is spoken, show and speak next question
                    const nextQ = nextQuestion;
                    setCurrentQuestion(nextQ);
                    latestInputRef.current = ''; 
                    
                    const aiMsg = { id: 'q_' + nextQ.id, sender: 'ai', text: nextQ.text };
                    setMessages(prev => [...prev, aiMsg]);
                    
                    speak(nextQ.text, () => {
                        // 4. Finally, start recording for the new question
                        startRecording();
                    });
                }
            });
        } catch (error) {
            console.error(error);
            const errMsg = { id: Date.now(), sender: 'ai', text: "Sorry, I couldn't process your answer. Please try again." };
            setMessages(prev => [...prev, errMsg]);
        } finally {
            setLoading(false);
        }
    };

    if (!currentQuestion) return <div className="min-h-screen bg-bg-dark text-white flex justify-center items-center">Loading...</div>;

    const progress = (currentQuestion.order / currentQuestion.totalQuestions) * 100;

    return (
        <div className="min-h-screen bg-bg-dark flex flex-col items-center py-8 px-4 relative">
            <AnimatePresence>
                {!interviewStarted && (
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md"
                    >
                        <motion.div 
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            className="glass p-10 rounded-3xl text-center max-w-sm border border-primary/30"
                        >
                            <div className="w-20 h-20 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-6 text-primary border border-primary/50 shadow-[0_0_20px_rgba(79,70,229,0.3)]">
                                <FaVolumeUp className="text-3xl" />
                            </div>
                            <h3 className="text-2xl font-bold text-white mb-2">Ready to Start?</h3>
                            <p className="text-gray-400 mb-8">Make sure your sound is on. The AI will ask questions via audio.</p>
                            <div className="flex gap-4">
                                <button 
                                    onClick={() => speak("Sound test successful. You are ready to begin.")}
                                    className="flex-1 bg-gray-800 hover:bg-gray-700 text-white font-semibold py-3 rounded-xl border border-gray-700 transition"
                                >
                                    Test Sound
                                </button>
                                <button 
                                    onClick={() => setInterviewStarted(true)}
                                    className="flex-[2] bg-primary hover:bg-indigo-500 text-white font-bold py-3 rounded-xl transition shadow-[0_0_20px_rgba(79,70,229,0.4)]"
                                >
                                    Start Interview
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Header section */}
            <div className="w-full max-w-4xl flex justify-between items-end mb-4">
                <div>
                    <h2 className="text-2xl font-bold text-white mb-2">AI Interviewer</h2>
                    <div className="text-primary font-medium">{role}</div>
                </div>
                <div className="text-right">
                    <div className="text-gray-400 mb-2">Question {currentQuestion.order} of {currentQuestion.totalQuestions}</div>
                    <div className="w-48 h-2 bg-gray-700 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-primary to-secondary transition-all duration-500" style={{ width: `${progress}%` }}></div>
                    </div>
                </div>
            </div>

            {/* Chat Area */}
            <div className="w-full max-w-4xl flex-1 glass rounded-3xl overflow-hidden flex flex-col border border-gray-700 shadow-2xl relative">
                <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
                    <AnimatePresence>
                        {messages.map((msg) => (
                            <motion.div 
                                key={msg.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                                <div className={`flex gap-4 max-w-[80%] ${msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${msg.sender === 'user' ? 'bg-secondary' : 'bg-primary'}`}>
                                        {msg.sender === 'user' ? <FaUser className="text-white" /> : <FaRobot className="text-white" />}
                                    </div>
                                    <div className={`p-4 rounded-2xl ${msg.sender === 'user' ? 'bg-secondary/20 text-emerald-100 border border-secondary/30 rounded-tr-sm' : 'bg-gray-800 text-gray-200 border border-gray-700 rounded-tl-sm'}`}>
                                        <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                                        {msg.sender === 'ai' && (
                                            <button onClick={() => speak(msg.text)} className="mt-2 text-gray-400 hover:text-primary transition flex items-center gap-1 text-sm">
                                                <FaVolumeUp /> Listen
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                        {loading && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
                                <div className="flex gap-4">
                                    <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                                        <FaRobot className="text-white" />
                                    </div>
                                    <div className="p-4 rounded-2xl bg-gray-800 border border-gray-700 flex items-center gap-2">
                                        <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                                        <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                                        <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                    <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div className="p-4 bg-gray-900 border-t border-gray-700">
                    <form onSubmit={handleSubmit} className="flex items-end gap-2 relative">
                        <textarea
                            value={inputText}
                            onChange={(e) => {
                                const val = e.target.value;
                                setInputText(val);
                                latestInputRef.current = val; // Keep ref in sync for timer
                                resetSilenceTimer(); // Reset timer on typing
                            }}
                            placeholder={isRecording ? "Listening..." : "Type your answer..."}
                            className={`flex-1 bg-gray-800 border ${isRecording ? 'border-red-500 ring-1 ring-red-500' : 'border-gray-700'} rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-primary resize-none min-h-[60px] max-h-[200px] transition-all`}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSubmit();
                                }
                            }}
                        />
                        <div className="flex gap-2 mb-1">
                            <button 
                                type="button"
                                onClick={toggleRecording}
                                className={`p-4 rounded-xl transition flex items-center justify-center ${isRecording ? 'bg-red-500 hover:bg-red-600 animate-pulse' : 'bg-gray-700 hover:bg-gray-600 text-gray-300'}`}
                            >
                                {isRecording ? <FaStopCircle className="text-white text-xl" /> : <FaMicrophone className="text-xl" />}
                            </button>
                            <button 
                                type="submit"
                                id="submit-answer-btn"
                                disabled={loading || (!inputText.trim() && !isRecording)}
                                className={`p-4 rounded-xl transition flex items-center justify-center ${!inputText.trim() && !isRecording ? 'bg-gray-700 text-gray-500' : 'bg-primary hover:bg-indigo-500 text-white shadow-[0_0_10px_rgba(79,70,229,0.5)]'}`}
                            >
                                <FaPaperPlane className="text-xl" />
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Interview;
