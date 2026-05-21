import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
dotenv.config();

const test = async () => {
    try {
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY.trim());
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const result = await model.generateContent("Hi");
        const response = await result.response;
        console.log("SUCCESS:", response.text());
    } catch (error) {
        console.error("TEST FAILED:", error.message);
        if (error.status) console.error("STATUS:", error.status);
    }
};

test();
