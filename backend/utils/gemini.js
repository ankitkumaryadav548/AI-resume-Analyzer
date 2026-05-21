import { GoogleGenerativeAI } from '@google/generative-ai';

const getModel = (modelName = "gemini-1.5-flash") => {
    const apiKey = process.env.GEMINI_API_KEY ? process.env.GEMINI_API_KEY.trim() : '';
    const genAI = new GoogleGenerativeAI(apiKey);
    return genAI.getGenerativeModel({ model: modelName });
};

const isQuotaError = (error) => {
    const msg = (error.message || "").toLowerCase();
    // Only treat 429 (Quota) and 503 (Overloaded) as retryable quota errors.
    // We remove 400 because it often indicates an invalid model name (Bad Request).
    return error.status === 429 || error.status === 503 ||
           msg.includes('429') || msg.includes('quota') || msg.includes('limit') || msg.includes('exhausted') || msg.includes('resource_exhausted');
};

export const detectRoleFromResume = async (resumeText) => {
    if (process.env.USE_MOCK_GEMINI === 'true') {
        console.log('Using Mock Gemini for role detection');
        const text = resumeText.toLowerCase();
        if (text.includes('data scientist') || text.includes('machine learning')) return 'Data Scientist';
        if (text.includes('cybersecurity') || text.includes('security')) return 'Cybersecurity Analyst';
        if (text.includes('full stack') || text.includes('mern') || text.includes('react')) return 'Full Stack Developer';
        return 'Professional Candidate';
    }

    const models = ["gemma-4-31b-it", "gemma-3-27b-it", "gemini-2.5-flash", "gemini-flash-latest"];
    
    for (const modelName of models) {
        try {
            console.log(`Trying model: ${modelName} for role detection...`);
            const model = getModel(modelName);
            const prompt = `Based on the following resume text, identify the primary job role or domain of the candidate. Return strictly ONLY the role name as a single string (max 3 words). Resume text: ${resumeText.substring(0, 5000)}`;
            
            const result = await model.generateContent(prompt);
            const response = await result.response;
            return response.text().trim();
        } catch (error) {
            if (isQuotaError(error)) {
                console.warn(`Quota exceeded for ${modelName}, waiting 1s and trying next...`);
                await new Promise(resolve => setTimeout(resolve, 1000));
                continue;
            }
            console.error(`Error with ${modelName}:`, error.message);
        }
    }
    return "Candidate";
};

export const generateInterviewQuestions = async (role, resumeText) => {
    if (process.env.USE_MOCK_GEMINI === 'true') {
        console.log('Using Mock Gemini for question generation');
        const preview = resumeText.substring(0, 50).replace(/\n/g, ' ');
        return [
            { text: `Based on your background, can you explain your experience with the technologies mentioned in your resume, like "${preview}..."?`, difficulty: 'basic' },
            { text: `What has been the most technically challenging project you worked on as described in your resume?`, difficulty: 'intermediate' },
            { text: `How do you stay updated with the latest trends and best practices in your field?`, difficulty: 'advanced' },
            { text: `Can you describe a situation where you had to work under a tight deadline?`, difficulty: 'basic' },
            { text: `Where do you see yourself professionally in the next 3 to 5 years?`, difficulty: 'intermediate' }
        ];
    }

    const models = ["gemma-4-31b-it", "gemma-3-27b-it", "gemini-2.5-flash", "gemini-flash-latest"];
    
    for (const modelName of models) {
        try {
            console.log(`Trying model: ${modelName} for question generation...`);
            const model = getModel(modelName);
            const prompt = `You are an expert technical interviewer. Based ONLY on the candidate's resume (projects, experience, certifications), generate 5 unique interview questions. 
            Format your response EXACTLY as a JSON array of objects: [{"text": "question", "difficulty": "basic/intermediate/advanced"}]. 
            Do not include markdown formatting.
            Resume text: ${resumeText.substring(0, 5000)}`;

            const result = await model.generateContent(prompt);
            const response = await result.response;
            const text = response.text().trim();
            const cleanJson = text.replace(/```json\n?|\n?```/g, '').trim();
            return JSON.parse(cleanJson);
        } catch (error) {
            if (isQuotaError(error)) {
                console.warn(`Quota exceeded for ${modelName}, waiting 1s and trying next...`);
                await new Promise(resolve => setTimeout(resolve, 1000));
                continue;
            }
            console.error(`Error with ${modelName} (questions):`, error.message);
        }
    }
    
    throw new Error('All AI models are currently at their limit. Please try again in 1 minute.');
};

export const evaluateAnswer = async (questionText, userAnswer, role) => {
    if (process.env.USE_MOCK_GEMINI === 'true') {
        console.log('Using Mock Gemini for answer evaluation');
        return {
            score: 7,
            strengths: ["Good basic understanding", "Clear communication"],
            weaknesses: ["Lacks deep technical detail"],
            suggestedImprovement: "Try to incorporate more specific technical terms and examples.",
            betterSampleAnswer: `A strong candidate should focus on specific examples and metrics when explaining this concept.`
        };
    }

    const models = ["gemma-4-31b-it", "gemma-3-27b-it", "gemini-2.5-flash", "gemini-flash-latest"];
    
    for (const modelName of models) {
        try {
            console.log(`Trying model: ${modelName} for evaluation...`);
            const model = getModel(modelName);
            const prompt = `You are an expert technical interviewer. 
            Evaluate the following answer for a ${role} position.
            
            Question: "${questionText}"
            Answer: "${userAnswer}"
            
            Provide a constructive evaluation in JSON format:
            {
              "score": 0-10,
              "feedbackMessage": "...",
              "strengths": ["..."],
              "weaknesses": ["..."],
              "suggestedImprovement": "...",
              "betterSampleAnswer": "...",
              "followUpQuestion": "Optional: A specific follow-up question based on the user's answer. Return null if no follow-up is needed."
            }
            Do not include markdown formatting.`;

            const result = await model.generateContent(prompt);
            const response = await result.response;
            const text = response.text().trim();
            const cleanJson = text.replace(/```json\n?|\n?```/g, '').trim();
            return JSON.parse(cleanJson);
        } catch (error) {
            if (isQuotaError(error)) {
                console.warn(`Quota exceeded for ${modelName}, waiting 1s and trying next...`);
                await new Promise(resolve => setTimeout(resolve, 1000));
                continue;
            }
            console.error(`Error with ${modelName} (eval):`, error.message);
        }
    }

    return {
        score: 5,
        feedbackMessage: "That's an interesting perspective. I've noted your answer, but I'm currently having a small technical glitch with my deep analysis. Let's keep going!",
        strengths: ["Answer received"],
        weaknesses: ["AI evaluation temporarily unavailable"],
        suggestedImprovement: "",
        betterSampleAnswer: "",
        followUpQuestion: null
    };
};
