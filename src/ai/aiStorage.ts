import type { AIConversation } from './types';

const AI_STORAGE_KEY = 'calcfusion_ai_conversations_v1';
const MAX_CONVERSATIONS = 50;

export function loadAIConversations(): AIConversation[] {
  try {
    const raw = window.localStorage.getItem(AI_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as AIConversation[]) : [];
  } catch {
    return [];
  }
}

export function saveAIConversations(conversations: AIConversation[]): void {
  try {
    window.localStorage.setItem(
      AI_STORAGE_KEY,
      JSON.stringify(conversations.slice(0, MAX_CONVERSATIONS)),
    );
  } catch {
    // Gracefully ignore storage errors
  }
}

export function createNewConversation(): AIConversation {
  const now = Date.now();
  return {
    id: `ai_conv_${now}_${Math.random().toString(36).slice(2, 7)}`,
    title: 'New Chat',
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
}

export function deriveConversationTitle(firstPrompt: string): string {
  const cleaned = firstPrompt.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'New Chat';
  return cleaned.length > 42 ? `${cleaned.slice(0, 42)}…` : cleaned;
}
