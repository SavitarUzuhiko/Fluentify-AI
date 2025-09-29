export enum Language {
  UZ = "Uzbek",
  EN = "English",
  DE = "German",
  AR = "Arabic",
  JA = "Japanese",
  RU = "Russian",
  KO = "Korean",
}

export enum TaskType {
  TRANSLATE = 'TRANSLATE',
  FILL_IN_THE_BLANK = 'FILL_IN_THE_BLANK',
  MULTIPLE_CHOICE = 'MULTIPLE_CHOICE',
}

export type TaskStatus = 'pending' | 'completed' | 'correct' | 'incorrect';

export interface Task {
  id: string;
  type: TaskType;
  title: string;
  description: string;
  question: string;
  options?: string[];
  correctAnswer: string;
  userAnswer: string;
  status: TaskStatus;
  feedback: string;
}

export interface RoadmapStep {
  title: string;
  description: string;
  translatedTitle: string;
  translatedDescription: string;
  isCompleted: boolean;
}

export interface VocabularyWord {
  word: string;
  translation: string;
  pronunciation?: string;
}

export interface UserProgress {
  tasksCompleted: number;
  correctAnswers: number;
  vocabularyLearned: number;
  roadmapProgress: number;
}

export interface User {
  name: string;
  email: string;
  picture: string;
  access_token: string;
}