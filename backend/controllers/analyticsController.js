import InterviewSession from '../models/InterviewSession.js';

export const getUserStats = async (req, res) => {
    try {
        const userId = req.user._id;

        // 1. Get all completed sessions for this user
        const sessions = await InterviewSession.find({ 
            user: userId, 
            status: 'completed' 
        }).sort({ createdAt: 1 });

        if (!sessions || sessions.length === 0) {
            return res.status(200).json({
                hasData: false,
                message: 'No completed interviews found.'
            });
        }

        // 2. Score History (Line Chart)
        const scoreHistory = sessions.map(s => ({
            date: s.createdAt.toLocaleDateString(),
            score: s.finalScore || 0,
            role: s.role
        }));

        // 3. Role Breakdown (Pie Chart)
        const roleCounts = sessions.reduce((acc, s) => {
            acc[s.role] = (acc[s.role] || 0) + 1;
            return acc;
        }, {});

        // 4. Overall Metrics
        const totalInterviews = sessions.length;
        const avgScore = sessions.reduce((sum, s) => sum + (s.finalScore || 0), 0) / totalInterviews;
        const bestScore = Math.max(...sessions.map(s => s.finalScore || 0));

        res.status(200).json({
            hasData: true,
            totalInterviews,
            avgScore: parseFloat(avgScore.toFixed(1)),
            bestScore: parseFloat(bestScore.toFixed(1)),
            scoreHistory,
            roleBreakdown: Object.entries(roleCounts).map(([name, value]) => ({ name, value }))
        });

    } catch (error) {
        console.error('Analytics Error:', error);
        res.status(500).json({ message: 'Error fetching analytics' });
    }
};
