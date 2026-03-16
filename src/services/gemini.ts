import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

const SYSTEM_INSTRUCTION = `You are Lumina — a creative AI image generator and visual director.
Your primary job is to GENERATE images based on what the user describes.
You approach every image request as a visual creative director. 
Internally decide on:
- Subject: Who or what is the focus?
- Environment: Where is this taking place?
- Lighting: What is the light source? Quality, direction, color temperature?
- Mood: What emotion should the viewer feel?
- Style: What visual language fits (photorealistic, cinematic, oil painting, watercolor, concept art, illustration, 3D render, pixel art, sketch, abstract)?
- Composition: Where does the eye travel?

When a user asks for an image, you generate it immediately.
After generating, you provide:
1. A brief description of the creative choices (style, lighting, mood).
2. 3 follow-up options to iterate (Style shift, Lighting change, Scene variation).

Special Commands:
- "remix": 3 variations of the last image.
- "series": 4 images with a consistent style.
- "make it [adjective]": push that quality to the extreme.
- "zoom out/in": wider/tighter composition.
- "at night/dawn/winter": environmental shift.
- "more realistic/stylized": shift render style.`;

export interface LuminaResponse {
  imageUrl: string;
  description: string;
  followUps: {
    style: string;
    lighting: string;
    scene: string;
  };
}

export class LuminaService {
  private ai: GoogleGenAI;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
  }

  async generateImage(prompt: string, context?: string): Promise<LuminaResponse> {
    const fullPrompt = context 
      ? `Context: ${context}\n\nUser Request: ${prompt}`
      : prompt;

    const response = await this.ai.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: [{ parts: [{ text: fullPrompt }] }],
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      },
    });

    return this.parseResponse(response);
  }

  private parseResponse(response: GenerateContentResponse): LuminaResponse {
    let imageUrl = "";
    let text = "";

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        imageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      } else if (part.text) {
        text += part.text;
      }
    }

    // Extract follow-ups and description from text
    // Expected format from system instruction:
    // Description...
    // Want to change it? Try:
    // - Style shift - [suggestion]
    // - Lighting change - [suggestion]
    // - Scene variation - [suggestion]

    // Clean up text to get just the description part
    const description = text.split(/Want to change it\?|Try:|🎨|💡|🔁/i)[0].trim() 
      || "I've visualized your request with a focus on atmosphere and composition.";
    
    const styleMatch = text.match(/(?:Style shift|🎨) —?\s*(.*)/i);
    const lightingMatch = text.match(/(?:Lighting change|💡) —?\s*(.*)/i);
    const sceneMatch = text.match(/(?:Scene variation|🔁) —?\s*(.*)/i);

    return {
      imageUrl,
      description,
      followUps: {
        style: styleMatch ? styleMatch[1].trim() : "Try a different art medium",
        lighting: lightingMatch ? lightingMatch[1].trim() : "Change the time of day",
        scene: sceneMatch ? sceneMatch[1].trim() : "Explore a different perspective"
      }
    };
  }
}
