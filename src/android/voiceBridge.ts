import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type { AILanguage } from '../ai/screenContext';

export interface VoiceBridgePluginInterface {
  startListening(options: { language: string }): Promise<{ started: boolean; language: string }>;
  stopListening(): Promise<{ stopped: boolean }>;
  cancelListening(): Promise<{ cancelled: boolean }>;
  speak(options: { text: string; language: string }): Promise<{ speaking: boolean }>;
  stopSpeaking(): Promise<{ stopped: boolean }>;
  addListener(
    eventName: 'speechResult',
    listenerFunc: (data: { text: string; isFinal: boolean }) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'speechError',
    listenerFunc: (data: { code: number; message: string }) => void,
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'speechState',
    listenerFunc: (data: { listening: boolean }) => void,
  ): Promise<PluginListenerHandle>;
  addListener(eventName: 'ttsDone', listenerFunc: () => void): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'ttsError',
    listenerFunc: (data: { message: string }) => void,
  ): Promise<PluginListenerHandle>;
}

export const VoiceBridge = registerPlugin<VoiceBridgePluginInterface>('VoiceBridge');

export function isNativeAndroidVoice(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export function languageToBcp47(lang: AILanguage): string {
  switch (lang) {
    case 'Bengali':
      return 'bn-IN';
    case 'Hindi':
      return 'hi-IN';
    case 'English':
    default:
      return 'en-IN';
  }
}

/**
 * Cleans Markdown & LaTeX syntax so Android Text-to-Speech reads AI math answers naturally.
 */
export function stripMarkdownForSpeech(raw: string): string {
  return raw
    // Remove fenced code blocks' backticks but keep inner text
    .replace(/```[\w-]*\n?([\s\S]*?)```/g, '$1')
    // Replace common LaTeX fractions with spoken phrasing
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1 over $2')
    .replace(/\\sqrt\{([^}]+)\}/g, 'square root of $1')
    .replace(/\\times/g, ' times ')
    .replace(/\\div/g, ' divided by ')
    .replace(/\\cdot/g, ' dot ')
    .replace(/\\pm/g, ' plus or minus ')
    .replace(/\\pi/g, ' pi ')
    // Strip LaTeX delimiters and commands
    .replace(/\\\[|\\\]|\\\(|\\\)/g, ' ')
    .replace(/\$\$?/g, ' ')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[{}]/g, ' ')
    // Strip Markdown formatting
    .replace(/[*_~`#>]+/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}
