const { GoogleGenAI } = require("@google/genai");

const get_gemini_client = async () => {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY is not configured");
    }

    const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY
    });

    return ai;
};

module.exports = get_gemini_client;