export interface MemeText {
  id: string;
  content: string;
  x: number;
  y: number;
  color: string;
  fontSize: number;
  isDragging?: boolean;
}

export interface GeneratedCaption {
  text: string;
  tone: 'funny' | 'sarcastic' | 'wholesome' | 'dark';
}

export enum ProcessingStatus {
  IDLE = 'IDLE',
  ANALYZING = 'ANALYZING', // Generating captions
  EDITING = 'EDITING',     // Editing image
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}

export interface Template {
  id: string;
  url: string;
  name: string;
}