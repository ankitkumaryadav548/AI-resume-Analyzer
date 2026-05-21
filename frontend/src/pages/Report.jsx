import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from '../api/axios';
import { motion } from 'framer-motion';
import { Chart as ChartJS, RadialLinearScale, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';

ChartJS.register(RadialLinearScale, ArcElement, Tooltip, Legend);

const Report = () => {
    const { sessionId } = useParams();
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchReport = async () => {
            try {
                const res = await axios.get(`/interview/report/${sessionId}`);
                setReport(res.data);
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };
        fetchReport();
    }, [sessionId]);

    if (loading) return <div className="min-h-screen bg-bg-dark flex justify-center items-center text-white">Generating Report...</div>;
    if (!report) return <div className="min-h-screen bg-bg-dark flex justify-center items-center text-white">Report not found.</div>;

    const { session, qna } = report;

    // Simple Score Chart Data
    const chartData = {
        labels: ['Score', 'Remaining'],
        datasets: [
            {
                data: [session.finalScore, 10 - session.finalScore],
                backgroundColor: ['#10B981', '#1E293B'],
                borderWidth: 0,
            },
        ],
    };

    return (
        <div className="min-h-screen bg-bg-dark p-6 pb-20">
            <nav className="max-w-5xl mx-auto flex justify-between items-center mb-8 glass p-4 rounded-xl">
                <div className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary">
                    Interview Report
                </div>
                <Link to="/dashboard" className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-white transition">
                    Back to Dashboard
                </Link>
            </nav>

            <main className="max-w-5xl mx-auto space-y-8">
                {/* Header Summary */}
                <motion.div 
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                    className="glass p-8 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-8 border border-gray-700"
                >
                    <div>
                        <h1 className="text-4xl font-bold text-white mb-2">Performance Summary</h1>
                        <p className="text-xl text-gray-400">Role: <span className="text-primary font-semibold">{session.role}</span></p>
                        <div className="mt-6 flex gap-4">
                            <div className="bg-gray-800 px-6 py-4 rounded-2xl border border-gray-700">
                                <div className="text-gray-400 text-sm mb-1">Total Questions</div>
                                <div className="text-3xl font-bold text-white">{qna.length}</div>
                            </div>
                            <div className="bg-gray-800 px-6 py-4 rounded-2xl border border-gray-700">
                                <div className="text-gray-400 text-sm mb-1">Status</div>
                                <div className="text-xl font-bold text-emerald-400 capitalize">{session.status}</div>
                            </div>
                        </div>
                    </div>
                    
                    <div className="w-48 h-48 relative">
                        <Doughnut data={chartData} options={{ cutout: '75%', plugins: { legend: { display: false }, tooltip: { enabled: false } } }} />
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <div className="text-4xl font-black text-white">{session.finalScore?.toFixed(1)}</div>
                            <div className="text-sm text-gray-400">out of 10</div>
                        </div>
                    </div>
                </motion.div>

                {/* QnA Breakdown */}
                <h2 className="text-2xl font-bold text-white mt-12 mb-6">Detailed Analysis</h2>
                <div className="space-y-6">
                    {qna.map((item, index) => (
                        <motion.div 
                            key={index}
                            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1 }}
                            className="bg-gray-900 border border-gray-700 rounded-3xl overflow-hidden"
                        >
                            <div className="p-6 bg-gray-800 border-b border-gray-700 flex justify-between items-start gap-4">
                                <div>
                                    <div className="text-sm font-bold text-primary mb-2 uppercase tracking-wider">Question {index + 1}</div>
                                    <h3 className="text-xl text-white font-semibold">{item.questionText}</h3>
                                </div>
                                <div className="bg-gray-900 px-4 py-2 rounded-xl border border-gray-700 text-center min-w-[80px]">
                                    <div className="text-xs text-gray-400 mb-1">Score</div>
                                    <div className={`text-xl font-bold ${item.evaluation?.score >= 7 ? 'text-emerald-400' : item.evaluation?.score >= 5 ? 'text-yellow-400' : 'text-red-400'}`}>
                                        {item.evaluation?.score}/10
                                    </div>
                                </div>
                            </div>
                            
                            <div className="p-6 space-y-6">
                                <div>
                                    <div className="text-sm font-bold text-gray-400 mb-2">Your Answer:</div>
                                    <p className="text-gray-300 italic p-4 bg-gray-800/50 rounded-xl border border-gray-700/50">{item.userAnswer}</p>
                                </div>
                                                                {item.evaluation && (
                                    <div className={`grid ${item.evaluation.suggestedImprovement ? 'md:grid-cols-2' : 'grid-cols-1'} gap-6`}>
                                        <div className="space-y-4">
                                            <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-2xl">
                                                <h4 className="text-emerald-400 font-bold mb-2 flex items-center gap-2">Strengths</h4>
                                                <ul className="list-disc list-inside text-gray-300 space-y-1">
                                                    {item.evaluation.strengths.map((s, i) => <li key={i}>{s}</li>)}
                                                </ul>
                                            </div>
                                            <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-2xl">
                                                <h4 className="text-red-400 font-bold mb-2 flex items-center gap-2">Weaknesses</h4>
                                                <ul className="list-disc list-inside text-gray-300 space-y-1">
                                                    {item.evaluation.weaknesses.map((w, i) => <li key={i}>{w}</li>)}
                                                </ul>
                                            </div>
                                        </div>
                                        {item.evaluation.suggestedImprovement && (
                                            <div className="space-y-4">
                                                <div className="bg-primary/10 border border-primary/20 p-4 rounded-2xl h-full flex flex-col">
                                                    <h4 className="text-primary font-bold mb-2">How to Improve</h4>
                                                    <p className="text-gray-300 mb-4">{item.evaluation.suggestedImprovement}</p>
                                                    {item.evaluation.betterSampleAnswer && (
                                                        <>
                                                            <h4 className="text-purple-400 font-bold mb-2">Better Sample Answer</h4>
                                                            <p className="text-gray-300 italic bg-gray-900 p-3 rounded-xl flex-1">{item.evaluation.betterSampleAnswer}</p>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    ))}
                </div>
            </main>
        </div>
    );
};

export default Report;
