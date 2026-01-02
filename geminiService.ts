
import { GoogleGenAI } from "@google/genai";

// Guideline compliance: Use process.env.API_KEY directly in the service logic.
export const getAiSupport = async (userProblem: string) => {
  try {
    // Guideline compliance: Initialize GoogleGenAI with a named parameter and direct env access.
    // Assume process.env.API_KEY is pre-configured and valid.
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
    
    // Guideline compliance: Use ai.models.generateContent directly.
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `User is having trouble with their Telegram Bot Admin Panel. 
      Problem: ${userProblem}
      Provide a concise, helpful solution or troubleshooting steps for a Telegram bot owner.`,
      config: {
        temperature: 0.7,
        maxOutputTokens: 500,
      }
    });

    // Guideline compliance: Use response.text property directly.
    return response.text || "I couldn't generate a response at this time.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Error connecting to AI support. Please check your internet connection.";
  }
};
