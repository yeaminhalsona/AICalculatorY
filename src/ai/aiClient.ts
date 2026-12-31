import { Capacitor } from '@capacitor/core';
import type { AIChatMessage, AIStatusResponse } from './types';
import type { AILanguage, ScreenContextSnapshot } from './screenContext';

const PROD_WEB_API = 'https://ai-calculator-y.vercel.app';
const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  (Capacitor.isNativePlatform() ? PROD_WEB_API : '')
).replace(/\/$/, '');

export async function fetchAIStatus(): Promise<AIStatusResponse> {
  const res = await fetch(`${API_BASE}/api/ai/status`);
  if (!res.ok) {
    throw new Error('Could not reach AI Calculator Y AI service.');
  }
  return (await res.json()) as AIStatusResponse;
}

export interface SendAIChatOptions {
  screenContext?: ScreenContextSnapshot;
  language?: AILanguage;
}

export async function sendAIChat(
  messages: AIChatMessage[],
  options?: SendAIChatOptions,
): Promise<{ reply: string; model: string }> {
  const payload = {
    messages: messages
      .filter((m) => !m.isError && m.text.trim().length > 0)
      .map((m) => ({
        role: m.role,
        text: m.text,
      })),
    ...(options?.screenContext ? { screenContext: options.screenContext } : {}),
    ...(options?.language ? { language: options.language } : {}),
  };

  const res = await fetch(`${API_BASE}/api/ai/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await res.json().catch(() => ({}))) as {
    reply?: string;
    model?: string;
    error?: string;
  };

  if (!res.ok || !data.reply) {
    throw new Error(
      data.error || `AI request failed with status ${res.status}. Please try again.`,
    );
  }

  return {
    reply: data.reply,
    model: data.model || 'gemini-3.5-flash-lite',
  };
}
