import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Capacitor } from '@capacitor/core';
import {
  AlertCircle,
  Bot,
  Check,
  Copy,
  Eraser,
  ExternalLink,
  Languages,
  Minus,
  Send,
  Wand2,
  X,
} from 'lucide-react';
import { sendAIChat } from '../ai/aiClient';
import { AIMarkdown } from '../ai/AIMarkdown';
import {
  captureScreenContext,
  getPageDisplayName,
  getSuggestedQuestions,
  type AILanguage,
} from '../ai/screenContext';
import type { AIChatMessage } from '../ai/types';
import { useAppState } from '../hooks/useAppState';

const FLOATING_STORAGE_KEY = 'calcfusion_floating_ai_v1';
const POPUP_DISMISSED_KEY = 'ai_calc_y_popup_dismissed';

function loadFloatingMessages(): AIChatMessage[] {
  try {
    const raw = window.localStorage.getItem(FLOATING_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as AIChatMessage[]).slice(-30) : [];
  } catch {
    return [];
  }
}

function saveFloatingMessages(messages: AIChatMessage[]): void {
  try {
    window.localStorage.setItem(FLOATING_STORAGE_KEY, JSON.stringify(messages.slice(-30)));
  } catch {
    // Ignore storage errors
  }
}

export function FloatingAIAssistant() {
  const { route, activeSubTab, navigate, copyWithFeedback } = useAppState();

  const [isOpen, setIsOpen] = useState(() => {
    try {
      // Mobile screens and native Android app: ALWAYS start closed
      if (Capacitor.isNativePlatform()) return false;
      const isDesktop =
        typeof window !== 'undefined' &&
        window.matchMedia('(min-width: 1024px)').matches;
      if (!isDesktop) return false;
      // Desktop / large laptop: open by default unless dismissed in this session
      return window.sessionStorage.getItem(POPUP_DISMISSED_KEY) !== 'true';
    } catch {
      return false;
    }
  });
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<AIChatMessage[]>(() => loadFloatingMessages());
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [language, setLanguage] = useState<AILanguage>('English');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const pageName = useMemo(() => getPageDisplayName(route), [route]);
  const suggestions = useMemo(() => getSuggestedQuestions(route), [route]);

  useEffect(() => {
    saveFloatingMessages(messages);
  }, [messages]);

  useEffect(() => {
    if (isOpen && !isMinimized) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      window.setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [messages.length, isSending, isOpen, isMinimized]);

  const sendWithContext = async (promptText: string, overrideLang?: AILanguage) => {
    const trimmed = promptText.trim();
    if (!trimmed || isSending) return;

    const effectiveLang = overrideLang ?? language;
    const screenContext = captureScreenContext(route, activeSubTab);

    const userMsg: AIChatMessage = {
      id: `f_u_${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: Date.now(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setIsSending(true);
    setIsOpen(true);
    setIsMinimized(false);

    try {
      const { reply } = await sendAIChat(nextMessages, {
        screenContext,
        language: effectiveLang,
      });
      const aiMsg: AIChatMessage = {
        id: `f_a_${Date.now()}`,
        role: 'model',
        text: reply,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      const errText =
        err instanceof Error ? err.message : 'Unable to reach CalcFusion AI backend.';
      setMessages((prev) => [
        ...prev,
        {
          id: `f_e_${Date.now()}`,
          role: 'model',
          text: errText,
          timestamp: Date.now(),
          isError: true,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleExplainScreen = () => {
    const prompt = `Explain this screen (${pageName}) in simple language: what this calculator/page does, what each visible field means, the formula used, and any visible result on the screen right now.`;
    void sendWithContext(prompt);
  };

  const handleSuggestion = (q: string) => {
    if (q.toLowerCase().includes('bengali')) {
      setLanguage('Bengali');
      void sendWithContext(
        `Explain the current screen (${pageName}), its fields, formula, and any visible result in simple Bengali.`,
        'Bengali',
      );
      return;
    }
    void sendWithContext(q);
  };

  const handleCopy = async (id: string, text: string) => {
    await copyWithFeedback(text, 'Copied AI response');
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <>
      {/* Expandable Context-Aware Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.95 }}
            transition={{ duration: 0.18 }}
            data-ai-ignore="true"
            className={`glass-panel-elevated fixed z-[75] flex flex-col overflow-hidden shadow-2xl ${
              isMinimized
                ? 'bottom-20 right-4 w-72 rounded-2xl sm:right-6'
                : 'inset-x-3 bottom-20 top-16 rounded-3xl sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[560px] sm:max-h-[calc(100vh-7.5rem)] sm:w-[400px]'
            }`}
            role="dialog"
            aria-label="AI Calculator Y Floating Assistant"
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-4 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="h-8 w-8 shrink-0 overflow-hidden rounded-xl bg-white p-0.5 shadow-md ring-1 ring-orange-400/40">
                  <img src="/logo.jpg" alt="AI Calculator Y" className="h-full w-full rounded-[10px] object-cover" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-bold text-[var(--text-primary)]">
                      AI Calculator Y
                    </span>
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  </div>
                  <div className="truncate text-[10.5px] font-medium text-emerald-500">
                    Online • Ready to Help
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {!isMinimized && route !== 'ai' && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      navigate('ai');
                    }}
                    className="rounded-lg p-1.5 text-[var(--text-muted)] transition hover:bg-white/10 hover:text-[var(--text-primary)]"
                    title="Open full CalcFusion AI page"
                    aria-label="Open full CalcFusion AI page"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsMinimized((m) => !m)}
                  className="rounded-lg p-1.5 text-[var(--text-muted)] transition hover:bg-white/10 hover:text-[var(--text-primary)]"
                  title={isMinimized ? 'Expand' : 'Minimize'}
                  aria-label={isMinimized ? 'Expand chat' : 'Minimize chat'}
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    setIsMinimized(false);
                    try {
                      window.sessionStorage.setItem(POPUP_DISMISSED_KEY, 'true');
                    } catch {
                      // ignore
                    }
                  }}
                  className="rounded-lg p-1.5 text-[var(--text-muted)] transition hover:bg-white/10 hover:text-[var(--text-primary)]"
                  title="Close"
                  aria-label="Close floating AI assistant"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {!isMinimized && (
              <>
                {/* Language Switcher + Explain This Screen Action */}
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-white/[0.02] px-3.5 py-2.5">
                  <button
                    type="button"
                    onClick={handleExplainScreen}
                    disabled={isSending}
                    className="accent-gradient inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11.5px] font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:brightness-110 disabled:opacity-50"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    Explain This Screen
                  </button>

                    <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => void sendWithContext(`Explain a calculation from ${pageName} clearly.`)}
                      disabled={isSending}
                      className="rounded-lg border border-orange-400/35 bg-orange-500/12 px-2.5 py-1 text-[10.5px] font-semibold text-orange-500 transition hover:bg-orange-500/20"
                    >
                      Explain a Calculation
                    </button>
                    <button
                      type="button"
                      onClick={() => void sendWithContext('Solve a math problem step by step and show the final answer clearly.')}
                      disabled={isSending}
                      className="rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-1 text-[10.5px] font-semibold text-emerald-500 transition hover:bg-emerald-500/20"
                    >
                      Solve a Math Problem
                    </button>
                    <button
                      type="button"
                      onClick={() => void sendWithContext(`Calculate & show steps for the current screen (${pageName}).`)}
                      disabled={isSending}
                      className="rounded-lg border border-[var(--border-subtle)] bg-white/5 px-2.5 py-1 text-[10.5px] font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
                    >
                      Calculate &amp; Show Steps
                    </button>
                    <button
                      type="button"
                      onClick={() => void sendWithContext(`Help me understand how to use this page (${pageName}) and what each field means.`)}
                      disabled={isSending}
                      className="rounded-lg border border-[var(--border-subtle)] bg-white/5 px-2.5 py-1 text-[10.5px] font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
                    >
                      Help with This Page
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <Languages className="mr-0.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
                    {(['English', 'Bengali', 'Hindi'] as AILanguage[]).map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => setLanguage(lang)}
                        className={`rounded-lg px-2 py-1 text-[10px] font-semibold transition ${
                          language === lang
                            ? 'bg-violet-500/25 text-violet-300 ring-1 ring-violet-500/40'
                            : 'text-[var(--text-muted)] hover:bg-white/5 hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {lang === 'English' ? 'EN' : lang === 'Bengali' ? 'বাংলা' : 'हिन्दी'}
                      </button>
                    ))}
                    {messages.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setMessages([])}
                        className="ml-1 rounded-lg p-1 text-[var(--text-muted)] hover:bg-rose-500/15 hover:text-rose-400"
                        title="Clear chat"
                        aria-label="Clear floating chat"
                      >
                        <Eraser className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Message List */}
                <div className="flex-1 space-y-3 overflow-y-auto px-3.5 py-3">
                  {messages.length === 0 ? (
                    <div className="space-y-3 py-2">
                      <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs leading-relaxed text-[var(--text-primary)]">
                        Hi! I&apos;m <strong>AI Calculator Y</strong>. Ask me anything about calculations, formulas, mathematics or science.
                      </div>
                      <div className="flex flex-col gap-1.5">
                        {suggestions.map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => handleSuggestion(q)}
                            className="rounded-xl border border-[var(--border-subtle)] bg-white/[0.03] px-3 py-2 text-left text-xs text-[var(--text-primary)] transition hover:border-violet-500/40 hover:bg-violet-500/10"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isUser = msg.role === 'user';
                      return (
                        <div
                          key={msg.id}
                          className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs ${
                              isUser
                                ? 'accent-gradient text-white shadow'
                                : msg.isError
                                  ? 'border border-rose-500/30 bg-rose-500/10 text-rose-300'
                                  : 'border border-[var(--border-subtle)] bg-white/[0.04]'
                            }`}
                          >
                            {isUser ? (
                              <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                            ) : msg.isError ? (
                              <div className="flex items-start gap-2">
                                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                <p className="leading-relaxed">{msg.text}</p>
                              </div>
                            ) : (
                              <>
                                <AIMarkdown content={msg.text} />
                                <div className="mt-2 flex justify-end border-t border-[var(--border-subtle)] pt-1.5">
                                  <button
                                    type="button"
                                    onClick={() => void handleCopy(msg.id, msg.text)}
                                    className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]"
                                  >
                                    {copiedId === msg.id ? (
                                      <>
                                        <Check className="h-3 w-3 text-emerald-400" />
                                        Copied
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-3 w-3" />
                                        Copy
                                      </>
                                    )}
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}

                  {isSending && (
                    <div className="flex items-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-white/[0.04] px-3.5 py-2.5 w-fit">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-violet-400 [animation-delay:-0.3s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-400 [animation-delay:-0.15s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-sky-400" />
                    </div>
                  )}

                  <div ref={bottomRef} />
                </div>

                {/* Bottom Input */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendWithContext(input);
                  }}
                  className="flex shrink-0 items-center gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-3"
                >
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={`Ask about ${pageName}...`}
                    className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-violet-500/60 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!input.trim() || isSending}
                    className="accent-gradient flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-md shadow-indigo-500/20 transition hover:brightness-110 disabled:opacity-40"
                    aria-label="Send question"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </form>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fixed Bottom-Right Floating Robot Button with "AI Use Me" Badge */}
      <div className="fixed bottom-5 right-4 z-[70] flex flex-col items-center gap-1.5 sm:bottom-6 sm:right-6">
        {!isOpen && (
          <motion.span
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="pointer-events-none select-none rounded-full border border-orange-400/50 bg-[#087443] px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white shadow-md"
          >
            AI Use Me
          </motion.span>
        )}
        <motion.button
          type="button"
          onClick={() => {
            setIsOpen((prev) => {
              const next = !prev;
              if (!next) {
                try {
                  window.sessionStorage.setItem(POPUP_DISMISSED_KEY, 'true');
                } catch {
                  // ignore
                }
              }
              return next;
            });
            setIsMinimized(false);
          }}
          animate={{ y: [0, -4, 0] }}
          transition={{ repeat: Infinity, duration: 3.2, ease: 'easeInOut' }}
          whileHover={{ scale: 1.07 }}
          whileTap={{ scale: 0.94 }}
          title="Ask AI Calculator Y"
          aria-label="Ask AI Calculator Y"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#138A45] via-[#087443] to-[#FF8A24] text-white shadow-[0_0_24px_rgba(19,138,69,0.45)] ring-2 ring-white/40 sm:h-14 sm:w-14"
        >
          {isOpen ? (
            <X className="h-5 w-5 sm:h-6 sm:w-6" />
          ) : (
            <Bot className="h-6 w-6 sm:h-7 sm:w-7" />
          )}
        </motion.button>
      </div>
    </>
  );
}
