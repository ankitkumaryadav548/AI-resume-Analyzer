import dotenv from 'dotenv';
dotenv.config();

const list = async () => {
    try {
        const apiKey = process.env.GEMINI_API_KEY.trim();
        const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
        console.log("Fetching from:", url.substring(0, 60) + "...");
        const resp = await fetch(url);
        const data = await resp.json();
        console.log("MODELS:", JSON.stringify(data, null, 2));
    } catch (error) {
        console.error("LIST FAILED:", error.message);
    }
};

list();
