const get_gemini_client = require("../config/gemini");

const ask_ai = async (req, res) => {
    try {
        const { question } = req.body;
        if (!question || !question.trim()) {
            return res.status(400).json({
                message: "Please enter a question"
            });
        }
        // console.log("User question:", question);
        const ai = await get_gemini_client();
        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: [
                {
                    role: "user",
                    parts: [{
                        text: `You are a helpful AI agent. Give clear, accurate, concise answers and ask a clarifying question when needed.\n\nUser request: ${question.trim()}`
                    }]
                }
            ]
        });

        return res.status(200).json({
            answer: response.text
        });
    } catch (error) {
        console.error("Error asking AI:", error);
        return res.status(500).json({
            message: "Failed to get an answer"
        });
    }
};

module.exports = { ask_ai };