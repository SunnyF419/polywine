import { getGenerativeModel, Schema } from 'firebase/ai';
import { PairingSuggestion } from '../types';
import { firebaseAIModelName, getFirebaseAI } from './firebase';

const responseText = async (result: Awaited<ReturnType<ReturnType<typeof getGenerativeModel>['generateContent']>>) => {
  const text = result.response.text();
  if (!text) throw new Error('The model returned an empty response.');
  return text;
};

const parseJson = <T>(text: string): T => JSON.parse(text) as T;

const pairingSchema = Schema.array({
  items: Schema.object({
    properties: {
      wineType: Schema.string(),
      specificRecommendation: Schema.string(),
      reasoning: Schema.string(),
      confidenceScore: Schema.number()
    }
  })
});

const labelSchema = Schema.object({
  properties: {
    wineName: Schema.string(),
    vintage: Schema.string(),
    producer: Schema.string(),
    region: Schema.string(),
    grape: Schema.string(),
    description: Schema.string()
  }
});

const getJsonModel = (responseSchema: ReturnType<typeof Schema.object> | ReturnType<typeof Schema.array>) =>
  getGenerativeModel(getFirebaseAI(), {
    model: firebaseAIModelName,
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema
    }
  });

const getTextModel = (systemInstruction?: string) =>
  getGenerativeModel(getFirebaseAI(), {
    model: firebaseAIModelName,
    ...(systemInstruction ? { systemInstruction } : {})
  });

const splitDataUrl = (dataUrl: string) => {
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,(.+)$/);
  if (!match) return { mimeType: 'image/jpeg', data: dataUrl };
  return {
    mimeType: match[1] === 'image/jpg' ? 'image/jpeg' : match[1],
    data: match[2]
  };
};

export const getWinePairing = async (food: string): Promise<PairingSuggestion[]> => {
  const model = getJsonModel(pairingSchema);
  const prompt = `Recommend 3 distinct wine pairings for the following dish: "${food}". Provide a mix of classic and adventurous pairings. Focus on wines accessible in Hong Kong.`;
  const result = await model.generateContent(prompt);
  return parseJson<PairingSuggestion[]>(await responseText(result));
};

export const analyzeWineLabel = async (image: string) => {
  const model = getJsonModel(labelSchema);
  const { mimeType, data } = splitDataUrl(image);
  const result = await model.generateContent([
    { inlineData: { mimeType, data } },
    {
      text: 'Analyze this wine label. Extract the Wine Name, Vintage, Producer, Region, and Grape Variety. Also provide a short 1-sentence description of what to expect from this wine style.'
    }
  ]);
  return parseJson<{
    wineName?: string;
    vintage?: string;
    producer?: string;
    region?: string;
    grape?: string;
    description?: string;
  } | null>(await responseText(result));
};

export const polishTastingNote = async (rawNotes: string, wineName: string): Promise<string> => {
  const model = getTextModel('You rewrite rough wine notes into concise, professional tasting reviews for a wine app.');
  const result = await model.generateContent(
    `I have written some rough tasting notes for a wine named "${wineName}": "${rawNotes}". Please rewrite these into a professional, elegant tasting review suitable for a wine app. Keep it under 60 words.`
  );
  return responseText(result);
};
