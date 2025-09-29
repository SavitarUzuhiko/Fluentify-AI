import { GoogleGenAI, Type } from "@google/genai";
import { Language, RoadmapStep, Task, TaskType, VocabularyWord } from '../types';
import { GEMINI_MODEL } from '../constants';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateRoadmap = async (targetLanguage: Language, userLanguage: Language): Promise<Omit<RoadmapStep, 'isCompleted' | 'translatedTitle' | 'translatedDescription'>[]> => {
    const prompt = `Create a 10-step language learning roadmap for a beginner learning ${targetLanguage} whose native language is ${userLanguage}. The roadmap should cover basic grammar, vocabulary, and practical skills. For each step, provide a concise title and a short description.`;

    const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        title: { type: Type.STRING },
                        description: { type: Type.STRING },
                    },
                    required: ["title", "description"],
                },
            },
        },
    });

    try {
        const jsonResponse = JSON.parse(response.text);
        return jsonResponse;
    } catch (e) {
        console.error("Failed to parse roadmap JSON:", response.text);
        throw new Error("Invalid JSON response from API for roadmap generation.");
    }
};

export const translateRoadmap = async (roadmap: Omit<RoadmapStep, 'isCompleted' | 'translatedTitle' | 'translatedDescription'>[], userLanguage: Language): Promise<{translatedTitle: string; translatedDescription: string}[]> => {
    const prompt = `Translate the following JSON array of roadmap steps into ${userLanguage}. Maintain the JSON structure.
    
    ${JSON.stringify(roadmap)}
    `;

    const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        title: { type: Type.STRING, description: "The translated title" },
                        description: { type: Type.STRING, description: "The translated description" },
                    },
                    required: ["title", "description"],
                },
            },
        },
    });
    
    try {
        const jsonResponse = JSON.parse(response.text);
        // Rename keys to match what the app expects
        return jsonResponse.map((item: {title: string, description: string}) => ({
            translatedTitle: item.title,
            translatedDescription: item.description
        }));
    } catch (e) {
        console.error("Failed to parse translated roadmap JSON:", response.text);
        throw new Error("Invalid JSON response from API for roadmap translation.");
    }
};

export const generateTasks = async (targetLanguage: Language, userLanguage: Language, taskCount: number, roadmapStep: RoadmapStep): Promise<Omit<Task, 'id' | 'userAnswer' | 'status' | 'feedback'>[]> => {
    const prompt = `
    Based on the learning roadmap step "${roadmapStep.translatedTitle}: ${roadmapStep.translatedDescription}", generate ${taskCount} language learning tasks for a ${userLanguage} speaker learning ${targetLanguage}.
    Create a mix of the following task types:
    - 'TRANSLATE': A sentence to translate from ${userLanguage} to ${targetLanguage}.
    - 'FILL_IN_THE_BLANK': A sentence in ${targetLanguage} with a missing word (represented by '___'). Provide the correct answer.
    - 'MULTIPLE_CHOICE': A question in ${targetLanguage} with 3-4 options, only one of which is correct.

    For each task, provide a title, a brief description, the question itself, the correct answer, and options if it's a multiple choice task.
    `;

    const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        type: { type: Type.STRING, enum: Object.values(TaskType) },
                        title: { type: Type.STRING },
                        description: { type: Type.STRING },
                        question: { type: Type.STRING },
                        options: { type: Type.ARRAY, items: { type: Type.STRING }, nullable: true },
                        correctAnswer: { type: Type.STRING },
                    },
                    required: ["type", "title", "description", "question", "correctAnswer"],
                },
            },
        },
    });

    try {
        const jsonResponse = JSON.parse(response.text);
        return jsonResponse;
    } catch (e) {
        console.error("Failed to parse tasks JSON:", response.text);
        throw new Error("Invalid JSON response from API for task generation.");
    }
};

export const generateVocabulary = async (targetLanguage: Language, userLanguage: Language, count: number): Promise<VocabularyWord[]> => {
    const prompt = `Generate a list of ${count} essential vocabulary words for a beginner learning ${targetLanguage}. For each word, provide the translation in ${userLanguage} and a simple phonetic pronunciation guide.`;

    const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        word: { type: Type.STRING },
                        translation: { type: Type.STRING },
                        pronunciation: { type: Type.STRING },
                    },
                    required: ["word", "translation", "pronunciation"],
                },
            },
        },
    });

    try {
        const jsonResponse = JSON.parse(response.text);
        return jsonResponse;
    } catch (e) {
        console.error("Failed to parse vocabulary JSON:", response.text);
        throw new Error("Invalid JSON response from API for vocabulary generation.");
    }
};


export const checkTask = async (task: Task, userAnswer: string, targetLanguage: Language, userLanguage: Language): Promise<{ isCorrect: boolean, feedback: string }> => {
    const prompt = `
    A user is learning ${targetLanguage}. Their native language is ${userLanguage}.
    Task Title: ${task.title}
    Task Question: ${task.question}
    Correct Answer: ${task.correctAnswer}
    User's Answer: ${userAnswer}

    Analyze the user's answer. Is it correct? Provide brief, encouraging feedback explaining why the answer is correct or incorrect. If it's incorrect, gently point out the mistake and provide the correct answer or a hint.
    `;
    
    const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    isCorrect: { type: Type.BOOLEAN },
                    feedback: { type: Type.STRING },
                },
                required: ["isCorrect", "feedback"],
            },
        },
    });

    try {
        const jsonResponse = JSON.parse(response.text);
        return jsonResponse;
    } catch (e) {
        console.error("Failed to parse check task JSON:", response.text);
        throw new Error("Invalid JSON response from API for checking task.");
    }
};