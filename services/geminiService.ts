import { GoogleGenAI, Type } from "@google/genai";
import { GeneratedCaption } from "../types";

// Initialize the Gemini client
// Note: We create a new instance in functions to ensure fresh state if needed, 
// though re-using a singleton is also acceptable if keys don't change. 
// For safety with potentially changing keys in some environments, we access process.env.API_KEY directly.

const getClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Generates funny meme captions for an image using Gemini 3 Pro Preview.
 */
export const generateMagicCaptions = async (base64Image: string): Promise<GeneratedCaption[]> => {
  const ai = getClient();
  
  // Remove header if present (e.g., "data:image/png;base64,")
  const cleanBase64 = base64Image.split(',')[1] || base64Image;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg", // Assuming JPEG for simplicity, widely compatible
              data: cleanBase64
            }
          },
          {
            text: "Analyze this image and suggest 5 funny, meme-worthy captions. Ensure they vary in tone (sarcastic, witty, classic meme style). Return strictly a JSON array."
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              text: { type: Type.STRING, description: "The caption text" },
              tone: { type: Type.STRING, description: "The tone of the caption", enum: ["funny", "sarcastic", "wholesome", "dark"] }
            },
            required: ["text", "tone"]
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as GeneratedCaption[];
    }
    throw new Error("No text returned from Gemini");
  } catch (error) {
    console.error("Error generating captions:", error);
    throw error;
  }
};

/**
 * Edits an image based on a text prompt using Gemini 2.5 Flash Image (Nano Banana).
 */
export const editMemeImage = async (base64Image: string, prompt: string): Promise<string> => {
  const ai = getClient();
  const cleanBase64 = base64Image.split(',')[1] || base64Image;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/png", // Using PNG for edits to preserve quality
              data: cleanBase64
            }
          },
          {
            text: `Edit this image: ${prompt}. Return only the edited image.`
          }
        ]
      },
      // Nano banana models do not support responseMimeType or responseSchema
    });

    // Extract image from response parts
    const parts = response.candidates?.[0]?.content?.parts;
    if (parts) {
      for (const part of parts) {
        if (part.inlineData && part.inlineData.data) {
          // Construct data URL
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }
    
    throw new Error("No image data returned from Gemini");
  } catch (error) {
    console.error("Error editing image:", error);
    throw error;
  }
};