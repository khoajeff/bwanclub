import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Square,
  RotateCcw,
  Sparkles,
  X,
  MessageCircle,
  Maximize2,
  Minimize2,
  FlaskConical,
  Users,
  Atom,
  type LucideIcon,
} from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { AppLanguage } from './Navbar';
import { generateBwanClubAdvisorReply } from '../utils/chemistryEngine';
import { SafeMarkdown } from '../utils/safeMarkdown';
import { GlowEffect } from './core/glow-effect';
import { TextLoop } from './core/text-loop';
import { Spotlight } from './core/spotlight';
import { TextShimmer } from './core/text-shimmer';
import { ProgressiveBlur } from './core/progressive-blur';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  showDonateNudge?: boolean;
}

interface FloatingAssistantWidgetProps {
  lang: AppLanguage;
}

interface QuickPromptChip {
  label: string;
  query: string;
  icon: LucideIcon;
  iconClassName: string;
}

const QUICK_PROMPTS_VI: QuickPromptChip[] = [
  {
    label: 'Lịch Lab Tour Gen 6',
    query: 'Lộ trình 12 tháng sự kiện và lịch Lab Tour của BWAN CLUB Gen 6 có những gì?',
    icon: FlaskConical,
    iconClassName: 'text-emerald-500 dark:text-emerald-400',
  },
  {
    label: '5 dự án của CLB',
    query: 'Giới thiệu 5 dự án trực tuyến của BWAN CLUB Gen 6',
    icon: Sparkles,
    iconClassName: 'text-violet-500 dark:text-violet-400',
  },
  {
    label: 'Cách đăng ký vào BWAN',
    query: 'Cách đăng ký tham gia BWAN CLUB và thông tin mở đơn hiện tại?',
    icon: Users,
    iconClassName: 'text-pink-500 dark:text-pink-400',
  },
  {
    label: 'Cân bằng phương trình',
    query: 'Hướng dẫn mình cách cân bằng phương trình hóa học theo phương pháp thăng bằng electron',
    icon: Atom,
    iconClassName: 'text-orange-500 dark:text-orange-400',
  },
];

const QUICK_PROMPTS_EN: QuickPromptChip[] = [
  {
    label: 'Gen 6 Lab Tour dates',
    query: 'What is the Gen 6 Lab Tour schedule and 12-month roadmap of BWAN CLUB?',
    icon: FlaskConical,
    iconClassName: 'text-emerald-500 dark:text-emerald-400',
  },
  {
    label: '5 club projects',
    query: 'Introduce the 5 online interactive projects of BWAN CLUB Gen 6',
    icon: Sparkles,
    iconClassName: 'text-violet-500 dark:text-violet-400',
  },
  {
    label: 'How to join BWAN',
    query: 'How can I apply to join BWAN CLUB and what is the recruitment status?',
    icon: Users,
    iconClassName: 'text-pink-500 dark:text-pink-400',
  },
  {
    label: 'Balance an equation',
    query: 'Help me balance a chemical equation step by step using the oxidation number method',
    icon: Atom,
    iconClassName: 'text-orange-500 dark:text-orange-400',
  },
];

const MAX_CHAT_MESSAGE_LENGTH = 4000;
const MAX_CHAT_HISTORY_COUNT = 20;
const MAX_CHAT_HISTORY_ITEM_LENGTH = 4000;

const EMPTY_LOOP_PHRASES_VI = [
  'phản ứng Hóa học',
  'lịch Lab Tour Gen 6',
  'cách vào CLB',
  'các dự án 3D',
] as const;

const EMPTY_LOOP_PHRASES_EN = [
  'chemical reactions',
  'Gen 6 Lab Tour dates',
  'joining the club',
  'our 3D projects',
] as const;

const PANEL_MORPH_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 32,
};

const GEMINI_GREETING_STYLE: React.CSSProperties = {
  backgroundImage:
    'linear-gradient(90deg, #4285F4 0%, #9B72CB 35%, #D96570 70%, #4285F4 100%)',
  backgroundSize: '200% auto',
  WebkitBackgroundClip: 'text',
  WebkitTextFillColor: 'transparent',
};

const GEMINI_GREETING_TRANSITION = {
  opacity: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
  filter: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
  y: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
  backgroundPosition: { duration: 8, ease: 'linear' as const, repeat: Infinity },
};

const ASSISTANT_TEXT_LOOP_TRANSITION = {
  type: 'spring' as const,
  stiffness: 900,
  damping: 80,
  mass: 10,
};

const ASSISTANT_TEXT_LOOP_VARIANTS = {
  initial: {
    y: 12,
    rotateX: 90,
    opacity: 0,
    filter: 'blur(4px)',
  },
  animate: {
    y: 0,
    rotateX: 0,
    opacity: 1,
    filter: 'blur(0px)',
  },
  exit: {
    y: -12,
    rotateX: -90,
    opacity: 0,
    filter: 'blur(4px)',
  },
};

const GLOW_COLORS = ['#6366F1', '#8B5CF6', '#38BDF8', '#A855F7'];
const COMPOSER_GLOW_COLORS = ['#38BDF8', '#818CF8', '#C084FC', '#F472B6', '#FB923C'];

const AURORA_BADGE_BG_CLASS =
  'bg-[linear-gradient(135deg,#38BDF8_0%,#818CF8_32%,#C084FC_62%,#F472B6_84%,#FB923C_100%)]';

function getWelcomeMessageText(lang: AppLanguage): string {
  if (lang === 'en') {
    return 'Hello! I am the **BWAN CLUB** Assistant (Le Quy Don High School for the Gifted, Da Nang).\n\nAsk me about our **5 online projects**, **Gen 6 12-month roadmap**, **4 club divisions**, **Gen 1–6 history**, or **chemistry topics** anytime!';
  }
  return 'Xin chào! Mình là Trợ lý thông tin của **BWAN CLUB** — Trường THPT Chuyên Lê Quý Đôn Đà Nẵng.\n\nBạn có thể hỏi mình về **5 dự án trực tuyến**, **lộ trình 12 tháng Gen 6**, **cơ cấu tổ chức 4 phân ban**, **lịch sử Gen 1–6** hoặc **kiến thức Hóa học** bất cứ lúc nào nhé!';
}

export const FloatingAssistantWidget: React.FC<
  FloatingAssistantWidgetProps
> = ({ lang }) => {
  const isEn = lang === 'en';
  const prefersReducedMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome-msg',
      role: 'model',
      text: getWelcomeMessageText(lang),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isStreamingReply, setIsStreamingReply] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const threadContainerRef = useRef<HTMLDivElement>(null);
  const launcherButtonRef = useRef<HTMLButtonElement>(null);
  const lastWarmupAtRef = useRef<number>(0);
  const userScrolledUpRef = useRef<boolean>(false);
  const activeAbortRef = useRef<AbortController | null>(null);

  const isEmptyState =
    messages.length === 1 &&
    (messages[0].id === 'welcome-msg' || messages[0].id === 'welcome-reset');

  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === 'welcome-msg' || m.id === 'welcome-reset'
          ? { ...m, text: getWelcomeMessageText(lang) }
          : m
      )
    );
  }, [lang]);

  useEffect(() => {
    if (!isOpen) return;
    // Silently wake serverless GPU container while user reads welcome & types (90s client cooldown)
    const now = Date.now();
    if (now - lastWarmupAtRef.current >= 90_000) {
      lastWarmupAtRef.current = now;
      fetch('/api/chat-warmup', {
        method: 'POST',
        keepalive: true,
      }).catch(() => {
        // Non-blocking silent pre-warm
      });
    }
    const el = threadContainerRef.current;
    if (el) {
      if (isEmptyState) {
        el.scrollTop = 0;
      } else if (!userScrolledUpRef.current) {
        el.scrollTop = el.scrollHeight;
      }
    }
  }, [messages, isOpen, isEmptyState]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsExpanded(false);
        setIsOpen(false);
        launcherButtonRef.current?.focus({ preventScroll: true });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const handleThreadScroll = () => {
    const el = threadContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    userScrolledUpRef.current = distanceFromBottom > 72;
  };

  const stopStreamingReply = () => {
    activeAbortRef.current?.abort();
    activeAbortRef.current = null;
    setLoading(false);
    setIsStreamingReply(false);
  };

  const navigateClubPath = (path: string) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setIsExpanded(false);
    setIsOpen(false);
  };

  const sendMessageToAssistant = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed) {
      setChatError(
        isEn
          ? 'Please enter a question before sending.'
          : 'Vui lòng nhập câu hỏi trước khi gửi.'
      );
      return;
    }

    if (trimmed.length > MAX_CHAT_MESSAGE_LENGTH) {
      setChatError(
        isEn
          ? `Message is too long (max ${MAX_CHAT_MESSAGE_LENGTH} characters).`
          : `Tin nhắn quá dài (tối đa ${MAX_CHAT_MESSAGE_LENGTH} ký tự).`
      );
      return;
    }

    setChatError(null);
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome-msg' && m.id !== 'welcome-reset')
      .slice(-MAX_CHAT_HISTORY_COUNT)
      .map((m) => ({
        role: m.role,
        text: m.text.slice(0, MAX_CHAT_HISTORY_ITEM_LENGTH),
      }));

    const nextUserQuestionCount =
      messages.filter((m) => m.role === 'user').length + 1;
    const isOnDonatePage =
      typeof window !== 'undefined' &&
      window.location.pathname.replace(/\/+$/, '') === '/donate';
    const shouldShowDonateNudge =
      !isOnDonatePage &&
      nextUserQuestionCount >= 3 &&
      (nextUserQuestionCount - 3) % 4 === 0;

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    userScrolledUpRef.current = false;
    setLoading(true);
    setIsStreamingReply(false);

    const abortController = new AbortController();
    activeAbortRef.current = abortController;

    try {
      const response = await fetch('/api/chat-stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream, application/json',
        },
        signal: abortController.signal,
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          lang,
        }),
      });

      const contentType = response.headers.get('content-type') || '';

      if (response.ok && contentType.includes('text/event-stream') && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        const streamMsgId = `model-${Date.now()}`;
        let buffer = '';
        let accumulated = '';
        let inserted = false;
        let streamSource: string | undefined;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split('\n\n');
          buffer = events.pop() || '';

          for (const rawEv of events) {
            for (const line of rawEv.split(/\r?\n/)) {
              const trimmedLine = line.trim();
              if (!trimmedLine.startsWith('data:')) continue;
              const jsonStr = trimmedLine.slice(5).trim();
              if (!jsonStr) continue;
              try {
                const parsed = JSON.parse(jsonStr) as {
                  delta?: string;
                  done?: boolean;
                  source?: string;
                };
                if (typeof parsed.source === 'string') {
                  streamSource = parsed.source;
                }
                if (typeof parsed.delta === 'string' && parsed.delta.length > 0) {
                  accumulated += parsed.delta;
                  if (!inserted) {
                    inserted = true;
                    setIsStreamingReply(true);
                    setMessages((prev) => [
                      ...prev,
                      { id: streamMsgId, role: 'model', text: accumulated },
                    ]);
                  } else {
                    const snapshot = accumulated;
                    setMessages((prev) =>
                      prev.map((m) =>
                        m.id === streamMsgId ? { ...m, text: snapshot } : m
                      )
                    );
                  }
                }
              } catch {
                // ignore malformed SSE chunk
              }
            }
          }
        }

        if (!inserted || !accumulated.trim()) {
          setMessages((prev) => [
            ...prev,
            {
              id: streamMsgId,
              role: 'model',
              text: generateBwanClubAdvisorReply(trimmed, lang),
            },
          ]);
        } else if (shouldShowDonateNudge && streamSource !== 'fallback') {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === streamMsgId ? { ...m, showDonateNudge: true } : m
            )
          );
        }
      } else if (response.ok && contentType.includes('application/json')) {
        const data = await response.json();
        const replyText =
          typeof data?.reply === 'string' && data.reply.trim()
            ? data.reply
            : generateBwanClubAdvisorReply(trimmed, lang);

        setMessages((prev) => [
          ...prev,
          {
            id: `model-${Date.now()}`,
            role: 'model',
            text: replyText,
            showDonateNudge: shouldShowDonateNudge,
          },
        ]);
      } else {
        if (response.status === 429 && contentType.includes('application/json')) {
          try {
            const errData = await response.json();
            if (typeof errData?.error === 'string') {
              setChatError(errData.error);
            }
          } catch {
            // ignore JSON parse errors
          }
        }
        await new Promise((resolve) => setTimeout(resolve, 180));
        setMessages((prev) => [
          ...prev,
          {
            id: `model-${Date.now()}`,
            role: 'model',
            text: generateBwanClubAdvisorReply(trimmed, lang),
          },
        ]);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 180));
      setMessages((prev) => [
        ...prev,
        {
          id: `model-${Date.now()}`,
          role: 'model',
          text: generateBwanClubAdvisorReply(trimmed, lang),
        },
      ]);
    } finally {
      if (activeAbortRef.current === abortController) {
        activeAbortRef.current = null;
      }
      setLoading(false);
      setIsStreamingReply(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessageToAssistant(input);
  };

  const quickPrompts = isEn ? QUICK_PROMPTS_EN : QUICK_PROMPTS_VI;
  const conversationMessages = messages.filter(
    (m) => m.id !== 'welcome-msg' && m.id !== 'welcome-reset'
  );

  return (
    <>
      <AnimatePresence>
        {isOpen && isExpanded && (
          <motion.div
            key="floating-assistant-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setIsExpanded(false)}
            aria-hidden="true"
            className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[2px]"
          />
        )}
      </AnimatePresence>

      <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end max-w-[calc(100vw-2rem)] sm:max-w-[calc(100vw-3rem)]">
        <AnimatePresence>
          {isOpen && (
            <motion.div
              key="floating-assistant-panel"
              role="dialog"
              aria-modal={isExpanded || undefined}
              data-testid="floating-assistant-panel"
              data-expanded={isExpanded ? 'true' : 'false'}
              aria-label={isEn ? 'BWAN CLUB Assistant' : 'Trợ Lý BWAN CLUB'}
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.78, y: 18, x: 8 }
              }
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { opacity: 1, scale: 1, y: 0, x: 0 }
              }
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.84, y: 14, x: 6 }
              }
              transition={
                prefersReducedMotion ? { duration: 0.16 } : PANEL_MORPH_SPRING
              }
              className={`relative mb-3 origin-bottom-right rounded-2xl bg-white/95 dark:bg-[#0E0D18]/92 backdrop-blur-2xl border border-zinc-200/90 dark:border-white/[0.12] shadow-[0_24px_64px_-16px_rgba(20,16,41,0.16),inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[0_28px_72px_-16px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,255,255,0.08)] overflow-hidden flex flex-col will-change-transform transition-[width,height,max-height] duration-300 ease-out ${
                isExpanded
                  ? 'w-[calc(100vw-2rem)] sm:w-[min(860px,calc(100vw-3rem))] h-[min(84dvh,800px)] max-h-[84dvh]'
                  : 'w-[calc(100vw-2rem)] sm:w-[420px] h-[min(78dvh,600px)] max-h-[min(78dvh,600px)]'
              }`}
            >
              {/* Soft Top Ambient Aurora Aura */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 -top-12 h-44 z-0 opacity-[0.09] dark:opacity-[0.13] blur-2xl"
                style={{
                  background:
                    'radial-gradient(60% 75% at 20% 20%, #38BDF8 0%, transparent 66%), radial-gradient(65% 80% at 52% 10%, #A855F7 0%, transparent 68%), radial-gradient(55% 75% at 84% 22%, #F472B6 0%, transparent 66%)',
                }}
              />

              {/* Seamless Gemini-style Minimal Header */}
              <div className="relative z-10 px-4 py-3 bg-transparent border-b border-zinc-200/80 dark:border-white/[0.08] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`flex h-6.5 w-6.5 shrink-0 items-center justify-center rounded-lg text-white shadow-[0_2px_12px_-2px_rgba(168,85,247,0.55)] ${AURORA_BADGE_BG_CLASS}`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                  </span>
                  <h2 className="font-display text-sm font-semibold tracking-[-0.01em] truncate text-zinc-900 dark:text-zinc-100">
                    {isEn ? 'BWAN Assistant' : 'Trợ Lý BWAN'}
                  </h2>
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setChatError(null);
                      setMessages([
                        {
                          id: 'welcome-reset',
                          role: 'model',
                          text: getWelcomeMessageText(lang),
                        },
                      ]);
                    }}
                    aria-label={isEn ? 'Start new chat' : 'Cuộc trò chuyện mới'}
                    title={isEn ? 'New chat' : 'Cuộc trò chuyện mới'}
                    className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100/90 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    data-testid="floating-chat-expand-btn"
                    onClick={() => setIsExpanded((prev) => !prev)}
                    aria-label={
                      isExpanded
                        ? isEn
                          ? 'Restore chat window size'
                          : 'Thu nhỏ khung chat'
                        : isEn
                        ? 'Expand chat window'
                        : 'Phóng to khung chat'
                    }
                    title={
                      isExpanded
                        ? isEn
                          ? 'Restore size'
                          : 'Thu nhỏ'
                        : isEn
                        ? 'Expand chat'
                        : 'Phóng to khung chat'
                    }
                    className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100/90 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
                  >
                    {isExpanded ? (
                      <Minimize2 className="w-4 h-4" />
                    ) : (
                      <Maximize2 className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsExpanded(false);
                      setIsOpen(false);
                    }}
                    aria-label={
                      isEn
                        ? 'Close BWAN CLUB Assistant'
                        : 'Đóng Trợ Lý BWAN CLUB'
                    }
                    title={isEn ? 'Close (Esc)' : 'Đóng (Esc)'}
                    className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100/90 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Thread Viewport with ProgressiveBlur at Top Edge */}
              <div className="relative z-10 flex-1 min-h-0 flex flex-col bg-transparent">
                <ProgressiveBlur
                  direction="top"
                  blurIntensity={0.8}
                  className="pointer-events-none absolute top-0 left-0 right-0 h-8 z-10"
                />

                <div
                  ref={threadContainerRef}
                  onScroll={handleThreadScroll}
                  data-testid="floating-chat-thread"
                  className="px-4 sm:px-5 py-5 overflow-y-auto flex-1 min-h-[220px] flex flex-col overscroll-contain"
                >
                  {isEmptyState ? (
                    <div
                      className={`my-auto w-full mx-auto flex flex-col gap-6 py-2 ${
                        isExpanded ? 'max-w-2xl' : 'max-w-full'
                      }`}
                    >
                      {/* Gemini Aurora Empty State Greeting */}
                      <div className="space-y-2.5 text-left">
                        <motion.h2
                          key={`assistant-greeting-${lang}-${messages[0]?.id}`}
                          initial={
                            prefersReducedMotion
                              ? { opacity: 0 }
                              : {
                                  opacity: 0,
                                  filter: 'blur(8px)',
                                  y: 10,
                                  backgroundPosition: '0% 50%',
                                }
                          }
                          animate={
                            prefersReducedMotion
                              ? { opacity: 1 }
                              : {
                                  opacity: 1,
                                  filter: 'blur(0px)',
                                  y: 0,
                                  backgroundPosition: ['0% 50%', '200% 50%'],
                                }
                          }
                          transition={
                            prefersReducedMotion
                              ? { duration: 0.2 }
                              : GEMINI_GREETING_TRANSITION
                          }
                          style={GEMINI_GREETING_STYLE}
                          className="font-display text-[1.625rem] sm:text-3xl font-semibold tracking-tight leading-[1.2] bg-clip-text text-transparent inline-block pb-0.5"
                        >
                          {isEn
                            ? 'Ask BWAN anything.'
                            : 'Hỏi gì cứ thả vào đây.'}
                        </motion.h2>

                        <p className="flex flex-wrap items-baseline gap-x-1.5 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400 text-left">
                          <span className="shrink-0">
                            {isEn ? 'Try asking about' : 'Thử hỏi về'}
                          </span>
                          <span className="inline-flex min-w-[10.5rem] sm:min-w-[11.25rem] text-left">
                            <TextLoop
                              key={`assistant-loop-${lang}`}
                              interval={2.6}
                              transition={ASSISTANT_TEXT_LOOP_TRANSITION}
                              variants={ASSISTANT_TEXT_LOOP_VARIANTS}
                              className="font-medium text-zinc-800 dark:text-zinc-200"
                            >
                              {(isEn
                                ? EMPTY_LOOP_PHRASES_EN
                                : EMPTY_LOOP_PHRASES_VI
                              ).map((phrase) => (
                                <span key={phrase}>{phrase}</span>
                              ))}
                            </TextLoop>
                          </span>
                        </p>
                      </div>

                      {/* Soft Gemini-style Rounded-Full Spotlight Suggestion Chips */}
                      <div
                        data-testid="floating-quick-prompts"
                        className="flex flex-wrap gap-2.5"
                      >
                        {quickPrompts.map((item) => {
                          const ChipIcon = item.icon;
                          return (
                            <motion.button
                              key={item.label}
                              type="button"
                              disabled={loading}
                              whileHover={
                                prefersReducedMotion
                                  ? undefined
                                  : { scale: 1.02, y: -1 }
                              }
                              whileTap={
                                prefersReducedMotion
                                  ? undefined
                                  : { scale: 0.97 }
                              }
                              onClick={() => sendMessageToAssistant(item.query)}
                              className="group relative overflow-hidden inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[0.8125rem] font-medium bg-zinc-100/80 hover:bg-zinc-100 text-zinc-800 border border-zinc-200/90 hover:border-zinc-300 dark:bg-white/[0.05] dark:hover:bg-white/[0.1] dark:text-zinc-100 dark:border-white/10 dark:hover:border-white/20 backdrop-blur-md transition-colors duration-200 cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-primary)]"
                            >
                              <Spotlight
                                size={120}
                                className="from-indigo-400/25 via-violet-400/15 to-transparent blur-xl"
                              />
                              <ChipIcon
                                aria-hidden="true"
                                className={`relative z-10 w-3.5 h-3.5 shrink-0 ${item.iconClassName}`}
                              />
                              <span className="relative z-10 whitespace-nowrap leading-none">
                                {item.label}
                              </span>
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`w-full mx-auto space-y-5 ${
                        isExpanded ? 'max-w-2xl' : 'max-w-full'
                      }`}
                    >
                      {conversationMessages.map((msg) =>
                        msg.role === 'user' ? (
                          <div key={msg.id} className="flex justify-end">
                            <div
                              className={`${
                                isExpanded ? 'max-w-[78%]' : 'max-w-[85%]'
                              } rounded-2xl rounded-br-sm px-4 py-2.5 text-[0.9375rem] leading-[1.6] whitespace-pre-line bg-indigo-50/90 text-zinc-900 border border-indigo-200/70 dark:bg-white/[0.08] dark:text-zinc-100 dark:border-white/[0.1]`}
                            >
                              {msg.text}
                            </div>
                          </div>
                        ) : (
                          <div
                            key={msg.id}
                            className="flex items-start gap-3 text-left"
                          >
                            <span
                              aria-hidden="true"
                              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white shadow-[0_2px_10px_-2px_rgba(168,85,247,0.5)] ${AURORA_BADGE_BG_CLASS}`}
                            >
                              <Sparkles className="w-3 h-3" />
                            </span>
                            <div className="min-w-0 flex-1 text-[0.9375rem] leading-[1.68] text-zinc-900 dark:text-zinc-100">
                              <SafeMarkdown
                                text={msg.text}
                                onNavigatePath={navigateClubPath}
                              />
                              {msg.showDonateNudge && (
                                <p className="mt-3 pt-2.5 border-t border-zinc-200/80 dark:border-white/[0.08] text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                                  {isEn ? (
                                    <>
                                      If you find this helpful, feel free to
                                      visit{' '}
                                      <a
                                        href="/donate"
                                        onClick={(e) => {
                                          e.preventDefault();
                                          navigateClubPath('/donate');
                                        }}
                                        className="font-semibold text-[var(--text-brand)] underline underline-offset-2 hover:opacity-85"
                                      >
                                        /donate
                                      </a>{' '}
                                      to support BWAN CLUB 💙
                                    </>
                                  ) : (
                                    <>
                                      Nếu bạn thấy hay và hữu ích thì ghé{' '}
                                      <a
                                        href="/donate"
                                        onClick={(e) => {
                                          e.preventDefault();
                                          navigateClubPath('/donate');
                                        }}
                                        className="font-semibold text-[var(--text-brand)] underline underline-offset-2 hover:opacity-85"
                                      >
                                        /donate
                                      </a>{' '}
                                      ủng hộ nhỏ cho CLB nha 💙
                                    </>
                                  )}
                                </p>
                              )}
                            </div>
                          </div>
                        )
                      )}

                      {loading && !isStreamingReply && (
                        <div
                          role="status"
                          aria-live="polite"
                          className="flex items-center gap-3 py-0.5"
                        >
                          <span
                            aria-hidden="true"
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white shadow-[0_2px_10px_-2px_rgba(168,85,247,0.5)] ${AURORA_BADGE_BG_CLASS}`}
                          >
                            <Sparkles className="w-3 h-3 animate-pulse" />
                          </span>
                          <TextShimmer
                            as="span"
                            duration={1.4}
                            spread={2}
                            className="text-[0.8125rem] font-semibold [--base-color:#312e81] [--base-gradient-color:#818cf8] dark:[--base-color:#a78bfa] dark:[--base-gradient-color:#ffffff]"
                          >
                            {isEn
                              ? 'BWAN Assistant is thinking...'
                              : 'Trợ Lý BWAN đang suy nghĩ...'}
                          </TextShimmer>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Gemini-style Soft Rounded Composer with Aurora GlowEffect */}
              <div className="relative z-10 px-4 pb-4 pt-2.5 bg-transparent border-t border-zinc-200/75 dark:border-white/[0.08] shrink-0">
                <div
                  className={`w-full mx-auto space-y-2 ${
                    isExpanded ? 'max-w-2xl' : 'max-w-full'
                  }`}
                >
                  {chatError && (
                    <p
                      role="alert"
                      className="text-[0.8125rem] text-[#DC2626] dark:text-[#F87171] font-semibold"
                    >
                      {chatError}
                    </p>
                  )}

                  <form onSubmit={handleSubmit}>
                    <label
                      htmlFor="floating-club-chat-input"
                      className="sr-only"
                    >
                      {isEn
                        ? 'Ask BWAN CLUB Assistant a question'
                        : 'Nhập câu hỏi cho Trợ lý BWAN CLUB'}
                    </label>
                    <div className="relative group/input rounded-2xl">
                      <GlowEffect
                        colors={COMPOSER_GLOW_COLORS}
                        mode="colorShift"
                        blur="soft"
                        duration={5}
                        scale={1.01}
                        className={`rounded-2xl transition-opacity duration-300 ${
                          loading
                            ? 'opacity-55'
                            : 'opacity-0 group-focus-within/input:opacity-60'
                        }`}
                      />
                      <div className="relative z-10 flex items-center gap-2 rounded-2xl pl-4 pr-2 py-2 bg-[#F5F5FA]/95 dark:bg-[#191826]/95 border border-zinc-200/90 dark:border-white/[0.12] group-focus-within/input:border-indigo-400/60 dark:group-focus-within/input:border-white/25 transition-colors">
                        <input
                          id="floating-club-chat-input"
                          data-testid="floating-chat-input"
                          type="text"
                          maxLength={MAX_CHAT_MESSAGE_LENGTH}
                          value={input}
                          onChange={(e) => {
                            setInput(e.target.value);
                            if (chatError) setChatError(null);
                          }}
                          placeholder={
                            isEn
                              ? 'Ask about projects, roadmap, or chemistry...'
                              : 'Hỏi về dự án, lộ trình hoặc Hóa học...'
                          }
                          className="flex-1 min-w-0 bg-transparent py-1 text-base text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none"
                        />
                        {loading ? (
                          <motion.button
                            type="button"
                            data-testid="floating-chat-stop-btn"
                            whileHover={
                              prefersReducedMotion ? undefined : { scale: 1.05 }
                            }
                            whileTap={
                              prefersReducedMotion ? undefined : { scale: 0.94 }
                            }
                            onClick={stopStreamingReply}
                            aria-label={
                              isEn ? 'Stop generating' : 'Dừng phản hồi'
                            }
                            title={isEn ? 'Stop generating' : 'Dừng phản hồi'}
                            className="inline-flex items-center justify-center h-9 w-9 rounded-full bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-[#0E0D18] dark:hover:bg-zinc-200 transition-colors cursor-pointer shrink-0"
                          >
                            <Square className="w-3.5 h-3.5 fill-current" />
                          </motion.button>
                        ) : (
                          <motion.button
                            type="submit"
                            data-testid="floating-chat-send-btn"
                            whileHover={
                              prefersReducedMotion ? undefined : { scale: 1.05 }
                            }
                            whileTap={
                              prefersReducedMotion ? undefined : { scale: 0.94 }
                            }
                            aria-label={isEn ? 'Send message' : 'Gửi tin nhắn'}
                            className={`inline-flex items-center justify-center h-9 w-9 rounded-full transition-all duration-200 cursor-pointer shrink-0 ${
                              input.trim().length > 0
                                ? 'bg-[linear-gradient(135deg,#38BDF8_0%,#818CF8_45%,#C084FC_75%,#F472B6_100%)] text-white shadow-[0_4px_16px_-2px_rgba(168,85,247,0.65)] hover:brightness-110'
                                : 'bg-[linear-gradient(135deg,#38BDF8_0%,#818CF8_45%,#C084FC_75%,#F472B6_100%)] text-white opacity-75 hover:opacity-100 shadow-[0_2px_10px_-2px_rgba(139,92,246,0.4)]'
                            }`}
                          >
                            <Send className="w-4 h-4" />
                          </motion.button>
                        )}
                      </div>
                    </div>
                  </form>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating Launcher Button with GlowEffect */}
        <div className="relative inline-flex group">
          <GlowEffect
            colors={GLOW_COLORS}
            mode="colorShift"
            blur="medium"
            duration={6}
            scale={1.04}
            className="rounded-full opacity-85 group-hover:opacity-100 transition-opacity duration-300"
          />
          <motion.button
            ref={launcherButtonRef}
            type="button"
            data-testid="floating-assistant-toggle"
            aria-expanded={isOpen}
            aria-label={
              isOpen
                ? isEn
                  ? 'Close BWAN CLUB Assistant'
                  : 'Đóng Trợ Lý BWAN CLUB'
                : isEn
                ? 'Open BWAN CLUB Assistant'
                : 'Mở Trợ Lý BWAN CLUB'
            }
            whileHover={
              prefersReducedMotion ? undefined : { scale: 1.03, y: -1 }
            }
            whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
            onClick={() =>
              setIsOpen((prev) => {
                if (prev) setIsExpanded(false);
                return !prev;
              })
            }
            className="relative inline-flex items-center gap-2.5 pl-4 pr-5 py-3 rounded-full bg-[#141029]/95 hover:bg-[#1b1538] text-zinc-50 border border-white/20 shadow-[0_12px_28px_-6px_rgba(20,16,41,0.55)] text-[0.875rem] font-semibold transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-primary)]"
          >
            {isOpen ? (
              <>
                <X className="w-4.5 h-4.5" />
                <span>{isEn ? 'Close Assistant' : 'Đóng Trợ Lý'}</span>
              </>
            ) : (
              <>
                <MessageCircle className="w-4.5 h-4.5" />
                <span>{isEn ? 'BWAN Assistant' : 'Trợ Lý BWAN'}</span>
              </>
            )}
          </motion.button>
        </div>
      </div>
    </>
  );
};
