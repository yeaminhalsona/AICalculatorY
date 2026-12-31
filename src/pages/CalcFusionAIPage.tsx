import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  BookOpen,
  Bot,
  Calculator,
  Check,
  Copy,
  Eraser,
  FlaskConical,
  History,
  MessageSquare,
  Mic,
  Plus,
  Send,
  Sparkles,
  Square,
  Trash2,
  TrendingUp,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  isNativeAndroidVoice,
  languageToBcp47,
  stripMarkdownForSpeech,
  VoiceBridge,
} from '../android/voiceBridge';
import {
  createNewConversation,
  deriveConversationTitle,
  loadAIConversations,
  saveAIConversations,
} from '../ai/aiStorage';
import { fetchAIStatus, sendAIChat } from '../ai/aiClient';
import { AIMarkdown } from '../ai/AIMarkdown';
import type { AILanguage, ScreenContextSnapshot } from '../ai/screenContext';
import type { AIChatMessage, AIConversation, AIStatusResponse } from '../ai/types';
import { useAppState } from '../hooks/useAppState';
import { formatRelativeTime } from '../utils/format';

const STARTER_PROMPTS = [
  {
    icon: Calculator,
    label: 'Step-by-step Math',
    prompt: 'Solve $2x^2 - 7x + 3 = 0$ step by step using the quadratic formula.',
  },
  {
    icon: FlaskConical,
    label: 'Scientific Formula',
    prompt: "Explain Ohm's Law and derive how electrical power relates to voltage and resistance.",
  },
  {
    icon: TrendingUp,
    label: 'Finance Explanation',
    prompt: 'Explain the difference between SIP compounding and a Fixed Deposit with a simple example.',
  },
  {
    icon: BookOpen,
    label: 'Study Assistant',
    prompt: 'Teach me matrix determinants for 2×2 and 3×3 matrices with an easy memory trick.',
  },
];

export function CalcFusionAIPage({
  hideExamples = false,
  androidScreenContext = null,
  onClose,
  onRefreshContext,
  enableVoice = false,
}: {
  hideExamples?: boolean;
  androidScreenContext?: ScreenContextSnapshot | null;
  onClose?: () => void;
  onRefreshContext?: () => ScreenContextSnapshot;
  enableVoice?: boolean;
} = {}) {
  const { copyWithFeedback } = useAppState();
  const [aiLanguage, setAiLanguage] = useState<AILanguage>('English');
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const preVoiceInputRef = useRef('');

  const [conversations, setConversations] = useState<AIConversation[]>(() => {
    const saved = loadAIConversations();
    return saved.length > 0 ? saved : [createNewConversation()];
  });
  const [activeId, setActiveId] = useState<string>(() => conversations[0]?.id ?? '');
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);
  const [aiStatus, setAiStatus] = useState<AIStatusResponse | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? conversations[0],
    [conversations, activeId],
  );

  // Persist AI conversations independently of calculator history
  useEffect(() => {
    saveAIConversations(conversations);
  }, [conversations]);

  // Check backend Gemini API readiness on mount
  useEffect(() => {
    let cancelled = false;
    fetchAIStatus()
      .then((status) => {
        if (!cancelled) {
          setAiStatus(status);
          setStatusError(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStatusError(
            'AI Calculator Y AI service is currently unreachable. If deployed on Vercel, verify GEMINI_API_KEY is added in Environment Variables and redeploy.',
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages.length, isSending]);

  // Native Android VoiceBridge event listeners & clean teardown on unmount
  useEffect(() => {
    if (!enableVoice || !isNativeAndroidVoice()) return;
    const handles: Array<{ remove: () => Promise<void> }> = [];
    let cancelled = false;

    const bind = async () => {
      const h1 = await VoiceBridge.addListener('speechResult', (data) => {
        if (cancelled) return;
        const prefix = preVoiceInputRef.current.trim();
        const combined = prefix ? `${prefix} ${data.text}` : data.text;
        setInput(combined);
        if (data.isFinal) {
          setIsListening(false);
          setVoiceError(null);
          textareaRef.current?.focus();
        }
      });
      const h2 = await VoiceBridge.addListener('speechError', (data) => {
        if (cancelled) return;
        setIsListening(false);
        setVoiceError(data.message || 'Voice recognition failed.');
      });
      const h3 = await VoiceBridge.addListener('speechState', (data) => {
        if (cancelled) return;
        setIsListening(Boolean(data.listening));
      });
      const h4 = await VoiceBridge.addListener('ttsDone', () => {
        if (cancelled) return;
        setSpeakingId(null);
      });
      const h5 = await VoiceBridge.addListener('ttsError', (data) => {
        if (cancelled) return;
        setSpeakingId(null);
        setVoiceError(data.message || 'Voice output unavailable.');
      });
      handles.push(h1, h2, h3, h4, h5);
    };

    void bind();

    return () => {
      cancelled = true;
      void VoiceBridge.cancelListening().catch(() => undefined);
      void VoiceBridge.stopSpeaking().catch(() => undefined);
      for (const h of handles) {
        void h.remove().catch(() => undefined);
      }
    };
  }, [enableVoice]);

  const handleStartVoice = async () => {
    if (!enableVoice) return;
    setVoiceError(null);
    if (!isNativeAndroidVoice()) {
      setVoiceError('Native Android voice input is available inside the Android app.');
      return;
    }
    try {
      preVoiceInputRef.current = input;
      await VoiceBridge.startListening({ language: languageToBcp47(aiLanguage) });
      setIsListening(true);
    } catch (err) {
      setIsListening(false);
      setVoiceError(
        err instanceof Error
          ? err.message
          : 'Microphone permission denied or speech recognition unavailable.',
      );
    }
  };

  const handleStopVoice = async () => {
    try {
      await VoiceBridge.stopListening();
    } catch {
      // ignore
    }
    setIsListening(false);
  };

  const handleCancelVoice = async () => {
    try {
      await VoiceBridge.cancelListening();
    } catch {
      // ignore
    }
    setInput(preVoiceInputRef.current);
    setIsListening(false);
    setVoiceError(null);
  };

  const handleToggleSpeak = async (id: string, text: string) => {
    if (!enableVoice) return;
    setVoiceError(null);
    if (!isNativeAndroidVoice()) {
      setVoiceError('Native Android voice output is available inside the Android app.');
      return;
    }
    if (speakingId === id) {
      await VoiceBridge.stopSpeaking().catch(() => undefined);
      setSpeakingId(null);
      return;
    }
    const clean = stripMarkdownForSpeech(text);
    if (!clean) return;
    try {
      setSpeakingId(id);
      await VoiceBridge.speak({ text: clean, language: languageToBcp47(aiLanguage) });
    } catch (err) {
      setSpeakingId(null);
      setVoiceError(
        err instanceof Error ? err.message : 'Text-to-Speech engine is unavailable.',
      );
    }
  };

  const handleNewChat = () => {
    const existingEmpty = conversations.find((c) => c.messages.length === 0);
    if (existingEmpty) {
      setActiveId(existingEmpty.id);
      setHistoryDrawerOpen(false);
      textareaRef.current?.focus();
      return;
    }
    const fresh = createNewConversation();
    setConversations((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setHistoryDrawerOpen(false);
    textareaRef.current?.focus();
  };

  const handleDeleteConversation = (id: string) => {
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (next.length === 0) {
        const fresh = createNewConversation();
        setActiveId(fresh.id);
        return [fresh];
      }
      if (activeId === id) {
        setActiveId(next[0].id);
      }
      return next;
    });
  };

  const handleClearCurrentConversation = () => {
    if (!activeConversation) return;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? { ...c, title: 'New Chat', messages: [], updatedAt: Date.now() }
          : c,
      ),
    );
  };

  const handleCopy = async (id: string, text: string) => {
    await copyWithFeedback(text, 'Copied AI response');
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  /**
   * Isolated "Explain This Screen" request for Android.
   * Reads fresh calculator context and sends ONLY that context (NOT previous chat messages)
   * so Gemini always explains the active calculator's real inputs, formula, and result.
   */
  const handleExplainScreen = async () => {
    if (isSending || !activeConversation) return;
    const ctx = onRefreshContext ? onRefreshContext() : androidScreenContext;
    if (!ctx) return;

    const fieldBlock =
      ctx.visibleFields.length > 0
        ? ctx.visibleFields.join('\n')
        : 'No filled input fields detected yet.';
    const summaryBlock = ctx.visibleSummary || 'No calculated result detected yet.';

    const displayLabel = `Explain ${ctx.pageName}${ctx.activeSubTab ? ` (${ctx.activeSubTab})` : ''} in ${aiLanguage}`;
    const isolatedPrompt = [
      `You are explaining the ACTIVE CALCULATOR SCREEN in AI Calculator Y. Do NOT explain this chat conversation or unrelated previous messages.`,
      `Language: ${aiLanguage} (respond strictly in ${aiLanguage}, keeping math symbols/LaTeX clean).`,
      `Active Calculator: ${ctx.pageName}`,
      `Active Heading: ${ctx.activeHeading}`,
      ctx.activeSubTab ? `Selected Operation / Mode: ${ctx.activeSubTab}` : '',
      `\nActual Input Values Entered by User:\n${fieldBlock}`,
      `\nVisible Screen Content & Result:\n${summaryBlock}`,
      `\nInstructions:`,
      `1. Clearly state the active calculator and selected operation.`,
      `2. Show the exact mathematical formula used using LaTeX ($...$ or $$...$$).`,
      `3. Substitute the user's ACTUAL input values into the formula.`,
      `4. Show every intermediate calculation in clear numbered steps. For matrices, explicitly show how each element is calculated. For EMI/finance/tax/unit/scientific, show each arithmetic step.`,
      `5. Highlight the Final Answer clearly.`,
      `6. Only if no actual inputs or results exist on screen, explain how to use this specific calculator.`,
      `7. Never give unrelated generic examples when actual calculation data is available.`,
    ]
      .filter(Boolean)
      .join('\n');

    const userMsg: AIChatMessage = {
      id: `msg_u_${Date.now()}`,
      role: 'user',
      text: displayLabel,
      timestamp: Date.now(),
    };
    const targetId = activeConversation.id;
    const nextMessages = [...activeConversation.messages, userMsg];

    setConversations((prev) =>
      prev.map((c) =>
        c.id === targetId
          ? {
              ...c,
              title: c.messages.length === 0 ? deriveConversationTitle(displayLabel) : c.title,
              messages: nextMessages,
              updatedAt: Date.now(),
            }
          : c,
      ),
    );
    setIsSending(true);

    try {
      // Isolated single-turn call: do NOT pass prior chat history!
      const isolatedTurn: AIChatMessage[] = [
        { ...userMsg, text: isolatedPrompt },
      ];
      const { reply } = await sendAIChat(isolatedTurn, {
        screenContext: ctx,
        language: aiLanguage,
      });
      const aiMsg: AIChatMessage = {
        id: `msg_a_${Date.now()}`,
        role: 'model',
        text: reply,
        timestamp: Date.now(),
      };
      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetId
            ? { ...c, messages: [...c.messages, aiMsg], updatedAt: Date.now() }
            : c,
        ),
      );
      if (enableVoice && autoSpeak) {
        void handleToggleSpeak(aiMsg.id, aiMsg.text);
      }
    } catch (err) {
      const errText =
        err instanceof Error ? err.message : 'Something went wrong while calling Gemini API.';
      const errMsg: AIChatMessage = {
        id: `msg_e_${Date.now()}`,
        role: 'model',
        text: errText,
        timestamp: Date.now(),
      };
      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetId
            ? { ...c, messages: [...c.messages, errMsg], updatedAt: Date.now() }
            : c,
        ),
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleSend = async (overrideText?: string) => {
    const trimmed = (overrideText ?? input).trim();
    if (!trimmed || isSending || !activeConversation) return;

    const userMsg: AIChatMessage = {
      id: `msg_u_${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: Date.now(),
    };

    const nextMessages = [...activeConversation.messages, userMsg];
    const targetId = activeConversation.id;

    setConversations((prev) =>
      prev.map((c) =>
        c.id === targetId
          ? {
              ...c,
              title: c.messages.length === 0 ? deriveConversationTitle(trimmed) : c.title,
              messages: nextMessages,
              updatedAt: Date.now(),
            }
          : c,
      ),
    );
    setInput('');
    setIsSending(true);

    try {
      const { reply } = await sendAIChat(
        nextMessages,
        androidScreenContext
          ? { screenContext: androidScreenContext, language: aiLanguage }
          : undefined,
      );
      const aiMsg: AIChatMessage = {
        id: `msg_a_${Date.now()}`,
        role: 'model',
        text: reply,
        timestamp: Date.now(),
      };
      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetId
            ? { ...c, messages: [...c.messages, aiMsg], updatedAt: Date.now() }
            : c,
        ),
      );
      if (enableVoice && autoSpeak) {
        void handleToggleSpeak(aiMsg.id, aiMsg.text);
      }
    } catch (err) {
      const errText =
        err instanceof Error ? err.message : 'Something went wrong while calling Gemini API.';
      const errMsg: AIChatMessage = {
        id: `msg_e_${Date.now()}`,
        role: 'model',
        text: errText,
        timestamp: Date.now(),
        isError: true,
      };
      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetId
            ? { ...c, messages: [...c.messages, errMsg], updatedAt: Date.now() }
            : c,
        ),
      );
    } finally {
      setIsSending(false);
    }
  };

  const renderHistoryList = () => (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] p-3.5">
        <button
          type="button"
          onClick={handleNewChat}
          className="accent-gradient flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:brightness-110"
        >
          <Plus className="h-4 w-4" />
          New Chat
        </button>
        <button
          type="button"
          onClick={() => setHistoryDrawerOpen(false)}
          className="ml-2 rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-white/10 lg:hidden"
          aria-label="Close conversation history"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
        <div className="px-2 pb-1.5 pt-1 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Conversations
        </div>
        {conversations.map((conv) => {
          const active = conv.id === activeConversation?.id;
          return (
            <div
              key={conv.id}
              className={`group flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 transition ${
                active
                  ? 'bg-violet-500/18 ring-1 ring-violet-500/35'
                  : 'hover:bg-white/5'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setActiveId(conv.id);
                  setHistoryDrawerOpen(false);
                }}
                className="flex min-w-0 flex-1 items-center gap-2 text-left"
              >
                <MessageSquare
                  className={`h-3.5 w-3.5 shrink-0 ${
                    active ? 'text-violet-400' : 'text-[var(--text-muted)]'
                  }`}
                />
                <div className="min-w-0">
                  <div className="truncate text-xs font-medium text-[var(--text-primary)]">
                    {conv.title}
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)]">
                    {formatRelativeTime(conv.updatedAt)}
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => handleDeleteConversation(conv.id)}
                className="rounded-md p-1 text-[var(--text-muted)] opacity-60 transition hover:bg-rose-500/15 hover:text-rose-400 hover:opacity-100"
                aria-label="Delete conversation"
                title="Delete chat"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      <div className="border-t border-[var(--border-subtle)] p-3 text-[11px] text-[var(--text-muted)]">
        Powered securely by <span className="font-semibold text-[var(--text-secondary)]">Google Gemini</span> via backend API.
      </div>
    </div>
  );

  return (
    <div
      className={`glass-panel flex w-full overflow-hidden ${
        onClose ? 'h-full min-h-0 rounded-none sm:rounded-3xl' : 'h-[calc(100vh-7rem)] min-h-[540px] rounded-3xl'
      }`}
    >
      {/* Desktop Conversation Sidebar */}
      <aside className="hidden w-[260px] shrink-0 border-r border-[var(--border-subtle)] bg-white/[0.015] lg:flex lg:flex-col">
        {renderHistoryList()}
      </aside>

      {/* Mobile History Drawer */}
      <AnimatePresence>
        {historyDrawerOpen && (
          <div className="fixed inset-0 z-[85] flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setHistoryDrawerOpen(false)}
              className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="glass-panel-elevated relative z-10 h-full w-[268px] border-r"
            >
              {renderHistoryList()}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Chat Pane */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Chat Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setHistoryDrawerOpen(true)}
              className="rounded-xl border border-[var(--border-subtle)] bg-white/5 p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] lg:hidden"
              aria-label="Open chat history"
            >
              <History className="h-4 w-4" />
            </button>
            <div className="h-9 w-9 shrink-0 overflow-hidden rounded-xl bg-white p-0.5 shadow-md ring-1 ring-orange-400/40">
              <img src="/logo.jpg" alt="AI Calculator Y AI" className="h-full w-full rounded-[10px] object-cover" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold text-[var(--text-primary)]">
                AI Calculator Y AI
              </h1>
              <p className="truncate text-[11px] text-[var(--text-muted)]">
                {aiStatus?.configured
                  ? `Connected · ${aiStatus.model}`
                  : 'Math, Science, Finance & Study Assistant'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleNewChat}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-white/5 px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-violet-500/40 hover:text-[var(--text-primary)] lg:hidden"
            >
              <Plus className="h-3.5 w-3.5" />
              New
            </button>
            <button
              type="button"
              disabled={!activeConversation || activeConversation.messages.length === 0}
              onClick={handleClearCurrentConversation}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-white/5 px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-rose-500/40 hover:text-rose-400 disabled:opacity-40"
              title="Clear current conversation"
            >
              <Eraser className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Clear</span>
            </button>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close AI Assistant"
                title="Close AI Assistant"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white/10 text-[var(--text-primary)] transition hover:border-rose-500/40 hover:bg-rose-500/15 hover:text-rose-400 active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Status Warning Banner if Backend/Key Missing */}
        {(statusError || (aiStatus && !aiStatus.configured)) && (
          <div className="mx-4 mt-3 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-300 sm:mx-6">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{statusError || aiStatus?.message}</span>
          </div>
        )}

        {/* Android Explain This Screen & Language Toolbar (only rendered when androidScreenContext is supplied) */}
        {androidScreenContext && (
          <div className="mx-3 mt-2 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-2 sm:mx-5">
            <button
              type="button"
              disabled={isSending}
              onClick={() => void handleExplainScreen()}
              className="accent-gradient inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-white shadow transition hover:brightness-110 disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Explain This Screen
            </button>

            <div className="flex items-center gap-1">
              {(['English', 'Bengali', 'Hindi'] as AILanguage[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setAiLanguage(lang)}
                  className={`rounded-lg px-2 py-1 text-[10.5px] font-bold transition ${
                    aiLanguage === lang
                      ? 'bg-[#FF9933] text-white'
                      : 'bg-white/10 text-[var(--text-secondary)]'
                  }`}
                >
                  {lang === 'English' ? 'EN' : lang === 'Bengali' ? 'বাংলা' : 'हिन्दी'}
                </button>
              ))}
              {enableVoice && (
                <button
                  type="button"
                  onClick={() => setAutoSpeak((v) => !v)}
                  title={autoSpeak ? 'Auto-read responses: ON' : 'Auto-read responses: OFF'}
                  aria-label="Toggle auto-read AI responses"
                  className={`ml-0.5 inline-flex h-6 w-6 items-center justify-center rounded-lg transition ${
                    autoSpeak
                      ? 'bg-emerald-600 text-white'
                      : 'bg-white/10 text-[var(--text-secondary)]'
                  }`}
                >
                  {autoSpeak ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Message Stream */}
        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
          {!activeConversation || activeConversation.messages.length === 0 ? (
            <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl accent-gradient text-white shadow-xl shadow-indigo-500/25">
                <Bot className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-xl font-extrabold text-[var(--text-primary)] sm:text-2xl">
                How can <span className="accent-gradient-text">AI Calculator Y AI</span> help you?
              </h2>
              <p className="mt-2 max-w-md text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                Ask general questions, solve math step-by-step with LaTeX equations, or break down science and finance concepts.
              </p>

              {!hideExamples && (
                <div className="mt-6 grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
                  {STARTER_PROMPTS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => void handleSend(item.prompt)}
                        className="rounded-2xl border border-[var(--border-subtle)] bg-white/[0.03] p-4 text-left transition hover:border-violet-500/40 hover:bg-violet-500/10"
                      >
                        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                          <Icon className="h-4 w-4 text-violet-400" />
                          {item.label}
                        </div>
                        <p className="mt-1.5 line-clamp-2 text-[11.5px] text-[var(--text-secondary)]">
                          {item.prompt}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="mx-auto max-w-3xl space-y-5">
              {activeConversation.messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.16 }}
                    className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                          msg.isError
                            ? 'bg-rose-500/20 text-rose-400'
                            : 'accent-gradient text-white shadow-md shadow-indigo-500/20'
                        }`}
                      >
                        {msg.isError ? <AlertCircle className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                      </div>
                    )}

                    <div
                      className={`group relative max-w-[85%] rounded-2xl px-4 py-3 ${
                        isUser
                          ? 'accent-gradient text-white shadow-md shadow-indigo-500/20'
                          : msg.isError
                            ? 'border border-rose-500/30 bg-rose-500/10 text-rose-300'
                            : 'border border-[var(--border-subtle)] bg-white/[0.04]'
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.text}</p>
                      ) : msg.isError ? (
                        <p className="text-xs leading-relaxed">{msg.text}</p>
                      ) : (
                        <AIMarkdown content={msg.text} />
                      )}

                      {!isUser && !msg.isError && (
                        <div className="mt-2.5 flex items-center justify-end gap-1.5 border-t border-[var(--border-subtle)] pt-2">
                          {enableVoice && (
                            <button
                              type="button"
                              onClick={() => void handleToggleSpeak(msg.id, msg.text)}
                              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                                speakingId === msg.id
                                  ? 'bg-emerald-500/20 text-emerald-400'
                                  : 'text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]'
                              }`}
                              aria-label={speakingId === msg.id ? 'Stop speaking' : 'Read response aloud'}
                            >
                              {speakingId === msg.id ? (
                                <>
                                  <Square className="h-3 w-3 fill-current" />
                                  Stop
                                </>
                              ) : (
                                <>
                                  <Volume2 className="h-3.5 w-3.5" />
                                  Listen
                                </>
                              )}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleCopy(msg.id, msg.text)}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] transition hover:bg-white/10 hover:text-[var(--text-primary)]"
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
                      )}
                    </div>

                    {isUser && (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white/10 text-[var(--text-primary)]">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                  </motion.div>
                );
              })}

              {isSending && (
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl accent-gradient text-white">
                    <Sparkles className="h-4 w-4 animate-pulse" />
                  </div>
                  <div className="flex items-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-white/[0.04] px-4 py-3.5">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-violet-400 [animation-delay:-0.3s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-indigo-400 [animation-delay:-0.15s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-sky-400" />
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {/* Bottom Composer */}
        <div className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-3 sm:p-4">
          {/* Voice Listening Status Bar */}
          <AnimatePresence>
            {enableVoice && isListening && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                className="mx-auto mb-2 flex max-w-3xl items-center justify-between gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-400"
              >
                <div className="flex items-center gap-2 font-semibold">
                  <span className="h-2.5 w-2.5 animate-ping rounded-full bg-rose-500" />
                  <span>Listening in {aiLanguage}...</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleStopVoice()}
                    className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
                  >
                    Stop
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCancelVoice()}
                    className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-bold text-[var(--text-primary)]"
                  >
                    Cancel
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Friendly Voice Error Banner */}
          {enableVoice && voiceError && (
            <div className="mx-auto mb-2 flex max-w-3xl items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-400">
              <span>{voiceError}</span>
              <button
                type="button"
                onClick={() => setVoiceError(null)}
                aria-label="Dismiss voice message"
                className="shrink-0 p-0.5 opacity-80 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-input)] p-2 focus-within:border-violet-500/60 focus-within:ring-2 focus-within:ring-violet-500/20"
          >
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend();
                }
              }}
              placeholder={
                hideExamples
                  ? 'Ask me anything or explain your question...'
                  : 'Ask AI Calculator Y AI anything (Enter to send, Shift+Enter for new line)...'
              }
              className="max-h-36 flex-1 resize-none bg-transparent px-2.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            {enableVoice && (
              <button
                type="button"
                disabled={isSending}
                onClick={() => void (isListening ? handleStopVoice() : handleStartVoice())}
                aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                title={isListening ? 'Stop listening' : `Speak in ${aiLanguage}`}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition disabled:opacity-40 ${
                  isListening
                    ? 'animate-pulse border-rose-500 bg-rose-500 text-white shadow-lg shadow-rose-500/30'
                    : 'border-[var(--border-subtle)] bg-white/10 text-[var(--text-primary)] hover:border-[#FF9933]/50 hover:text-[#FF9933]'
                }`}
              >
                {isListening ? <Square className="h-4 w-4 fill-current" /> : <Mic className="h-4 w-4" />}
              </button>
            )}
            <button
              type="submit"
              disabled={!input.trim() || isSending}
              className="accent-gradient flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
