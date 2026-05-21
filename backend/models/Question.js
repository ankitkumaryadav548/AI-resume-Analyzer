import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
    session: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'InterviewSession',
        required: true
    },
    questionText: {
        type: String,
        required: true
    },
    difficulty: {
        type: String,
        enum: ['basic', 'intermediate', 'advanced'],
        default: 'basic'
    },
    order: {
        type: Number,
        required: true
    }
}, { timestamps: true });

const Question = mongoose.model('Question', questionSchema);
export default Question;
