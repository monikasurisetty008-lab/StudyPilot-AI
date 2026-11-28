
import { sendChatMessage, sendImageForAnalysis } from "./api.js";

/* =================================
   STUDYPILOT AI - CHAT INTEGRATION
================================= */

// TEXT AI CHAT

export async function chatWithAI(message, history = []) {

    try {

        const response = await sendChatMessage(message, history);

        return response.reply ||
               response.message ||
               response.response ||
               "No response received.";

    }

    catch (error) {

        console.error("Chat error:", error);

        throw error;

    }

}


// IMAGE AI ANALYSIS

export async function analyzeChatImage(file, prompt = "") {

    try {

        const response = await sendImageForAnalysis(file, prompt);

        return response.reply ||
               response.message ||
               response.result ||
               response.response ||
               "Image analysis completed.";

    }

    catch (error) {

        console.error("Image analysis error:", error);

        throw error;

    }

}
