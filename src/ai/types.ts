export type AIChatRole = 'user' | 'model';

export interface AIChatMessage {
  id: string;
  role: AIChatRole;
  text: string;
  timestamp: number;
  isError?: boolean;
}

export interface AIConversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: AIChatMessage[];
}

export interface AIStatusResponse {
  configured: boolean;
  model: string;
  message: string;
}
