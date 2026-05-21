import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
import Resume from '../models/Resume.js';
import { detectRoleFromResume } from '../utils/gemini.js';

export const uploadResume = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }

        let extractedText = '';
        if (req.file.mimetype === 'application/pdf') {
            try {
                // With pdf-parse 1.1.1, the required module is the function itself
                const pdfData = await pdfParse(req.file.buffer);
                extractedText = pdfData.text;
            } catch (pdfErr) {
                console.error('PDF parsing error:', pdfErr);
                throw new Error('Failed to parse PDF file. Ensure it is not password protected.');
            }
        } else if (
            req.file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || 
            req.file.mimetype === 'application/msword'
        ) {
            try {
                const result = await mammoth.extractRawText({ buffer: req.file.buffer });
                extractedText = result.value;
            } catch (wordErr) {
                console.error('Word parsing error:', wordErr);
                throw new Error('Failed to parse Word file.');
            }
        } else if (req.file.mimetype === 'text/plain') {
            extractedText = req.file.buffer.toString('utf-8');
        }

        if (!extractedText.trim()) {
            throw new Error('Could not extract any text from the file.');
        }

        console.log(`Extracted text preview (${extractedText.length} chars): "${extractedText.substring(0, 100)}..."`);

        // Use Gemini to detect role
        const detectedRole = await detectRoleFromResume(extractedText);

        const resume = await Resume.create({
            user: req.user._id,
            extractedText,
            detectedRole
        });

        res.status(201).json({
            message: 'Resume uploaded successfully',
            resumeId: resume._id,
            detectedRole
        });
    } catch (error) {
        console.error('RESUME UPLOAD ERROR:', error);
        res.status(500).json({ message: error.message || 'Error processing resume' });
    }
};
