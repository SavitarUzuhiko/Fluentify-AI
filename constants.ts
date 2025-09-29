import { Language } from './types';

export const languageOptions = Object.entries(Language).map(([key, value]) => ({
  key: key as keyof typeof Language,
  value,
}));

export const GEMINI_MODEL = 'gemini-2.5-flash';

export const TASK_COUNT_OPTIONS = [10, 20, 50, 100];
