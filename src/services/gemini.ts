import { GoogleGenAI } from "@google/genai";
import { Video } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function getRecommendations(currentVideo: Video, allVideos: Video[]): Promise<Video[]> {
  try {
    const prompt = `
      Given the current video:
      Title: ${currentVideo.title}
      Description: ${currentVideo.description}
      Category: ${currentVideo.category}
      Tags: ${currentVideo.tags.join(", ")}

      And a list of available videos:
      ${allVideos.map(v => `- ID: ${v.id}, Title: ${v.title}, Category: ${v.category}`).join("\n")}

      Recommend the top 5 most relevant video IDs from the list. Return ONLY a JSON array of IDs.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-1.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    const recommendedIds: string[] = JSON.parse(response.text || "[]");
    return allVideos.filter(v => recommendedIds.includes(v.id));
  } catch (error) {
    console.error("Recommendation error:", error);
    // Fallback: return videos from same category
    return allVideos
      .filter(v => v.id !== currentVideo.id && v.category === currentVideo.category)
      .slice(0, 5);
  }
}

export async function generateSEOTags(title: string, description: string): Promise<string[]> {
  try {
    const prompt = `Generate 5-10 SEO keywords for a video titled "${title}" with description "${description}". Return ONLY a JSON array of strings.`;
    
    const response = await ai.models.generateContent({
      model: "gemini-1.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("SEO generation error:", error);
    return [];
  }
}
