import InterviewSession from '../models/InterviewSession.js';
import Resume from '../models/Resume.js';
import Question from '../models/Question.js';
import Answer from '../models/Answer.js';
import { generateInterviewQuestions, evaluateAnswer } from '../utils/gemini.js';

export const startSession = async (req, res) => {
    try {
        const { resumeId } = req.body;
        const resume = await Resume.findById(resumeId);

        if (!resume || resume.user.toString() !== req.user._id.toString()) {
            return res.status(404).json({ message: 'Resume not found' });
        }

        // Create new session
        const session = await InterviewSession.create({
            user: req.user._id,
            role: resume.detectedRole
        });

        // Generate questions
        const generatedQuestions = await generateInterviewQuestions(resume.detectedRole, resume.extractedText);

        // Save questions to DB
        const questionsToInsert = generatedQuestions.map((q, index) => ({
            session: session._id,
            questionText: q.text,
            difficulty: q.difficulty,
            order: index + 1
        }));

        await Question.insertMany(questionsToInsert);

        const firstQuestion = await Question.findOne({ session: session._id, order: 1 });

        res.status(201).json({
            sessionId: session._id,
            role: session.role,
            nextQuestion: {
                id: firstQuestion._id,
                text: firstQuestion.questionText,
                difficulty: firstQuestion.difficulty,
                order: firstQuestion.order,
                totalQuestions: generatedQuestions.length
            }
        });
    } catch (error) {
        console.error('CRITICAL ERROR IN startSession:', error);
        res.status(500).json({ 
            message: 'Error starting interview session',
            error: error.message 
        });
    }
};

export const submitAnswer = async (req, res) => {
    try {
        const { sessionId, questionId, userAnswer } = req.body;

        const session = await InterviewSession.findById(sessionId);
        const question = await Question.findById(questionId);

        if (!session || !question || session.user.toString() !== req.user._id.toString()) {
            return res.status(404).json({ message: 'Session or Question not found' });
        }

        // Evaluate answer
        const evaluation = await evaluateAnswer(question.questionText, userAnswer, session.role);

        // Save answer
        const answer = await Answer.create({
            question: questionId,
            userAnswer,
            score: evaluation.score,
            strengths: evaluation.strengths,
            weaknesses: evaluation.weaknesses,
            suggestedImprovement: evaluation.suggestedImprovement,
            betterSampleAnswer: evaluation.betterSampleAnswer
        });

        // 1. Check for Dynamic Follow-up
        if (evaluation.followUpQuestion) {
            console.log('Injecting follow-up question...');
            // Shift subsequent questions
            await Question.updateMany(
                { session: sessionId, order: { $gt: question.order } },
                { $inc: { order: 1 } }
            );

            // Create follow-up question
            const followUp = await Question.create({
                session: sessionId,
                questionText: evaluation.followUpQuestion,
                difficulty: 'intermediate', // Follow-ups are usually deeper
                order: question.order + 1
            });

            const totalQuestions = await Question.countDocuments({ session: sessionId });

            return res.status(200).json({
                message: 'Follow-up question generated',
                evaluation,
                isComplete: false,
                nextQuestion: {
                    id: followUp._id,
                    text: followUp.questionText,
                    difficulty: followUp.difficulty,
                    order: followUp.order,
                    totalQuestions
                }
            });
        }

        // 2. Find standard next question if no follow-up
        const totalQuestions = await Question.countDocuments({ session: sessionId });
        
        if (question.order < totalQuestions) {
            const nextQuestion = await Question.findOne({ session: sessionId, order: question.order + 1 });
            
            res.status(200).json({
                message: 'Answer submitted successfully',
                evaluation,
                isComplete: false,
                nextQuestion: {
                    id: nextQuestion._id,
                    text: nextQuestion.questionText,
                    difficulty: nextQuestion.difficulty,
                    order: nextQuestion.order,
                    totalQuestions
                }
            });
        } else {
            // Finish session
            session.status = 'completed';
            
            // Calculate final score
            const allQuestions = await Question.find({ session: sessionId });
            const allAnswers = await Answer.find({ question: { $in: allQuestions.map(q => q._id) } });
            
            const totalScore = allAnswers.reduce((sum, ans) => sum + ans.score, 0);
            session.finalScore = totalScore / allAnswers.length;
            
            await session.save();

            res.status(200).json({
                message: 'Interview completed',
                evaluation,
                isComplete: true,
                finalScore: session.finalScore
            });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error submitting answer' });
    }
};

export const getReport = async (req, res) => {
    try {
        const session = await InterviewSession.findById(req.params.sessionId);
        
        if (!session || session.user.toString() !== req.user._id.toString()) {
            return res.status(404).json({ message: 'Session not found' });
        }

        const questions = await Question.find({ session: session._id }).sort({ order: 1 });
        const qIds = questions.map(q => q._id);
        const answers = await Answer.find({ question: { $in: qIds } });

        const qna = questions.map(q => {
            const ans = answers.find(a => a.question.toString() === q._id.toString());
            return {
                questionText: q.questionText,
                difficulty: q.difficulty,
                userAnswer: ans ? ans.userAnswer : null,
                evaluation: ans ? {
                    score: ans.score,
                    strengths: ans.strengths,
                    weaknesses: ans.weaknesses,
                    suggestedImprovement: ans.suggestedImprovement,
                    betterSampleAnswer: ans.betterSampleAnswer
                } : null
            };
        });

        res.status(200).json({
            session: {
                role: session.role,
                status: session.status,
                finalScore: session.finalScore,
                createdAt: session.createdAt
            },
            qna
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error fetching report' });
    }
};
