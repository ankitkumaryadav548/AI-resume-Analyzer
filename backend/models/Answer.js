import mongoose from 'mongoose';

const answerSchema = new mongoose.Schema({
    question: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Question',
        required: true
    },
    userAnswer: {
        type: String,
        required: true
    },
    score: {
        type: Number,
        required: true // out of 10
    },
    strengths: {
        type: [String],
        default: []
    },
    weaknesses: {
        type: [String],
        default: []
    },
    suggestedImprovement: {
        type: String
    },
    betterSampleAnswer: {
        type: String
    }
}, { timestamps: true });

const Answer = mongoose.model('Answer', answerSchema);
export default Answer;
