
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getTacticalBriefing = async (altitude: number, lat: number, lng: number) => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Proporciona un informe táctico de supervivencia en ESPAÑOL para un excursionista en las coordenadas (${lat}, ${lng}) a una altitud de ${altitude} metros. 
                 Incluye: clima actual y pronóstico local basado en búsqueda en tiempo real, análisis de terreno, nivel estimado de oxígeno y 3 recomendaciones de seguridad críticas.`,
      config: {
        tools: [{ googleSearch: {} }]
      }
    });

    const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((chunk: any) => ({
      title: chunk.web?.title || 'Fuente',
      uri: chunk.web?.uri
    })) || [];

    return {
      text: response.text,
      sources
    };
  } catch (error) {
    console.error("Tactical Briefing failed:", error);
    return null;
  }
};

export const analyzeTerrain = async (altitude: number, lat: number, lng: number) => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Analyze terrain for coordinates (${lat}, ${lng}) and altitude ${altitude}m. 
                 Provide JSON only with: terrainType, oxygenLevel, weatherTrend, recommendations (array).`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            terrainType: { type: Type.STRING },
            oxygenLevel: { type: Type.STRING },
            weatherTrend: { type: Type.STRING },
            recommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          }
        }
      }
    });

    return JSON.parse(response.text);
  } catch (error) {
    return null;
  }
};
