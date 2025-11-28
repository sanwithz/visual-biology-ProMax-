import { GoogleGenAI, Type } from "@google/genai";
import { GraphData, QuizQuestion } from '../types';

export const generateBioGraph = async (topic: string, apiKey: string): Promise<GraphData> => {
  if (!apiKey) {
    throw new Error("API Key is missing. Please configure it in the settings.");
  }

  const ai = new GoogleGenAI({ apiKey });

  const prompt = `Generate a biological network graph for the topic: "${topic}".
  Focus on interactions between key concepts, molecules, or processes.
  Return strictly valid JSON matching the schema.
  Limit to 15-25 nodes for clarity.
  For 'group', assign a meaningful category label (e.g., "Reactant", "Product", "Enzyme", "Structure", "Process") or simply use "${topic}".
  Assign reasonable radius values based on importance (Core Concept: 25-40, Secondary: 15-20, Detail: 10-15).`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            nodes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING, description: "Unique name of the biological entity" },
                  group: { 
                    type: Type.STRING, 
                    description: "Category label for the node"
                  },
                  radius: { type: Type.NUMBER },
                  description: { type: Type.STRING, description: "Short scientific description (1 sentence)" }
                },
                required: ["id", "group", "radius"]
              }
            },
            links: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  source: { type: Type.STRING, description: "ID of source node" },
                  target: { type: Type.STRING, description: "ID of target node" },
                  label: { type: Type.STRING, description: "Short relationship text (e.g., 'inhibits', 'produces')" }
                },
                required: ["source", "target"]
              }
            }
          }
        }
      }
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("No data returned from Gemini");
    
    const data = JSON.parse(jsonText) as GraphData;
    
    return data;

  } catch (error) {
    console.error("Gemini Graph Generation Error:", error);
    throw error;
  }
};

export const explainNode = async (nodeId: string, context: string, apiKey: string): Promise<string> => {
    if (!apiKey) return "API Key is missing. Please configure it in settings.";

    try {
        const ai = new GoogleGenAI({ apiKey });
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: `Briefly explain the biological function of "${nodeId}" in the context of "${context}". Keep it under 50 words.`
        });
        return response.text || "No explanation available.";
    } catch (e) {
        console.error(e);
        return "Failed to fetch explanation.";
    }
};

export const generateLectureNotes = async (topic: string, nodeNames: string[], apiKey: string): Promise<string> => {
  if (!apiKey) throw new Error("API Key is missing.");

  const ai = new GoogleGenAI({ apiKey });
  const prompt = `Write a comprehensive Take-Home Lecture Note summary for a biology student about the topic "${topic}".
  
  Context: The student is visualizing a graph containing these concepts: ${nodeNames.slice(0, 20).join(', ')}.

  Structure the notes using Markdown:
  1. **Introduction**: Brief overview of ${topic}.
  2. **Core Mechanisms**: Explain the key processes connecting the concepts.
  3. **Key Structures/Molecules**: Highlight important entities.
  4. **Summary**: A concise wrapping up.
  
  Keep it educational, clear, and structured with bullet points.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt
    });
    return response.text || "Could not generate notes.";
  } catch (e) {
    console.error(e);
    throw new Error("Failed to generate lecture notes.");
  }
};

export const generateQuiz = async (topic: string, nodeNames: string[], apiKey: string): Promise<QuizQuestion[]> => {
  if (!apiKey) throw new Error("API Key is missing.");

  const ai = new GoogleGenAI({ apiKey });
  const prompt = `Create a mini-quiz of 5 multiple-choice questions to test understanding of biology topic "${topic}".
  Focus on the relationships between these concepts: ${nodeNames.slice(0, 20).join(', ')}.
  
  Return strictly valid JSON.
  Schema: Array of objects, each containing:
  - id (number)
  - question (string)
  - options (array of 4 strings)
  - answerIndex (number, 0-3 indicating the correct option)
  - explanation (string, brief explanation of why it is correct)`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.INTEGER },
              question: { type: Type.STRING },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              answerIndex: { type: Type.INTEGER },
              explanation: { type: Type.STRING }
            },
            required: ["id", "question", "options", "answerIndex", "explanation"]
          }
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No quiz data returned.");
    return JSON.parse(text) as QuizQuestion[];
  } catch (e) {
    console.error(e);
    throw new Error("Failed to generate quiz.");
  }
};