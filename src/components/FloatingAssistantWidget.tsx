import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  RotateCcw,
  Sparkles,
  X,
  MessageCircle,
  Minimize2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AppLanguage } from './Navbar';
import { generateBwanClubAdvisorReply } from '../utils/chemistryEngine';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

interface FloatingAssistantWidgetProps {
  lang: AppLanguage;
}

const QUICK_PROMPTS_VI = [
  {
    label: '5 dự án trực tuyến',
    query: 'Giới thiệu 5 dự án trực tuyến của BWAN CLUB Gen 6',
  },
  {
    label: 'Lộ trình Gen 6',
    query: 'Lộ trình 12 tháng sự kiện của BWAN CLUB Gen 6 có những gì?',
  },
  {
    label: 'Cách đăng ký CLB',
    query: 'Cách đăng ký tham gia BWAN CLUB và thông tin mở đơn hiện tại?',
  },
];

const QUICK_PROMPTS_EN = [
  {
    label: '5 online projects',
    query: 'Introduce the 5 online interactive projects of BWAN CLUB Gen 6',
  },
  {
    label: 'Gen 6 roadmap',
    query: 'What is in the 12-month Gen 6 event roadmap of BWAN CLUB?',
  },
  {
    label: 'How to join',
    query: 'How can I apply to join BWAN CLUB and what is the recruitment status?',
  },
];

function renderFormattedMessage(text: string): React.ReactNode {
  const parts = text.split(/(\*\*.*?\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-[#1F1F2E] dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded-md bg-[#EFEFFE] dark:bg-[#6C63FF]/25 text-[#4F46E5] dark:text-[#C4B5FD] font-mono text-[12px] font-semibold"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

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
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome-msg',
      role: 'model',
      text: getWelcomeMessageText(lang),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const threadContainerRef = useRef<HTMLDivElement>(null);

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
    if (isOpen && threadContainerRef.current) {
      threadContainerRef.current.scrollTo({
        top: threadContainerRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages, isOpen]);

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

    setChatError(null);
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const historyPayload = messages.map((m) => ({
      role: m.role,
      text: m.text,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/club/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          lang,
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (response.ok && contentType.includes('application/json')) {
        const data = await response.json();
        const replyText =
          typeof data?.reply === 'string' && data.reply.trim()
            ? data.reply
            : generateBwanClubAdvisorReply(trimmed, lang);

        setMessages((prev) => [
          ...prev,
          { id: `model-${Date.now()}`, role: 'model', text: replyText },
        ]);
      } else {
        await new Promise((resolve) => setTimeout(resolve, 220));
        setMessages((prev) => [
          ...prev,
          {
            id: `model-${Date.now()}`,
            role: 'model',
            text: generateBwanClubAdvisorReply(trimmed, lang),
          },
        ]);
      }
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 220));
      setMessages((prev) => [
        ...prev,
        {
          id: `model-${Date.now()}`,
          role: 'model',
          text: generateBwanClubAdvisorReply(trimmed, lang),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessageToAssistant(input);
  };

  const quickPrompts = isEn ? QUICK_PROMPTS_EN : QUICK_PROMPTS_VI;

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end">
      <AnimatePresence>
        {isOpen && (
          <motion.section
            key="floating-assistant-panel"
            data-testid="floating-assistant-panel"
            aria-label={isEn ? 'BWAN CLUB Assistant' : 'Trợ Lý BWAN CLUB'}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="mb-3 w-[calc(100vw-2rem)] sm:w-[400px] max-h-[min(78vh,600px)] rounded-[28px] bg-white dark:bg-[#14122B] border border-[#DCD9F2] dark:border-[#6C63FF]/40 shadow-2xl overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="px-5 py-3.5 bg-gradient-to-r from-[#6C63FF] via-[#5B52EC] to-[#0284C7] text-white flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white">
                  <Sparkles className="w-4.5 h-4.5" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-sm sm:text-[15px] font-extrabold leading-tight truncate">
                    {isEn ? 'BWAN CLUB Assistant' : 'Trợ Lý BWAN CLUB'}
                  </h2>
                  <p className="text-[11px] text-white/85 truncate">
                    {isEn
                      ? 'Projects · Gen 6 Roadmap · Chemistry Q&A'
                      : 'Dự án · Lộ trình Gen 6 · Hỏi đáp Hóa học'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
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
                  className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label={
                    isEn ? 'Close BWAN CLUB Assistant' : 'Thu gọn Trợ Lý BWAN CLUB'
                  }
                  className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Thread */}
            <div
              ref={threadContainerRef}
              data-testid="floating-chat-thread"
              className="p-4 sm:p-5 space-y-3.5 overflow-y-auto flex-1 min-h-[210px] bg-[#FAF9FF] dark:bg-[#0F0E22]"
            >
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed whitespace-pre-line ${
                      msg.role === 'user'
                        ? 'bg-[#6C63FF] text-white font-medium shadow-xs'
                        : 'bg-white dark:bg-[#1B1838] text-[#1F1F2E] dark:text-[#F8FAFC] border border-[#E6E3F4] dark:border-[#6C63FF]/25 shadow-2xs'
                    }`}
                  >
                    {msg.role === 'user'
                      ? msg.text
                      : renderFormattedMessage(msg.text)}
                  </div>
                  <span className="mt-1 text-[10px] font-mono text-[#5F6368] dark:text-[#94A3B8]">
                    {msg.role === 'user'
                      ? isEn
                        ? 'You'
                        : 'Bạn'
                      : isEn
                      ? 'BWAN CLUB Assistant'
                      : 'Trợ lý BWAN CLUB'}
                  </span>
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#6C63FF] dark:text-[#A39DFF]">
                  <Sparkles className="w-3.5 h-3.5 animate-spin" />
                  <span>
                    {isEn ? 'Assistant is replying...' : 'Trợ lý đang phản hồi...'}
                  </span>
                </div>
              )}
            </div>

            {/* Quick Suggestion Buttons + Input */}
            <div className="p-4 bg-white dark:bg-[#14122B] border-t border-[#E6E3F4] dark:border-[#6C63FF]/25 space-y-3 shrink-0">
              <div
                data-testid="floating-quick-prompts"
                className="flex flex-wrap items-center gap-2.5"
              >
                {quickPrompts.map((item) => (
                  <motion.button
                    key={item.label}
                    type="button"
                    whileHover={{ scale: 1.02, y: -1 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => sendMessageToAssistant(item.query)}
                    className="text-[13px] px-3.5 py-2 rounded-full bg-[#EFEFFE] dark:bg-[#6C63FF]/20 hover:bg-[#6C63FF] hover:text-white text-[#4F46E5] dark:text-[#C4B5FD] border border-[#D4D1F8] dark:border-[#6C63FF]/35 font-semibold transition-colors cursor-pointer leading-none"
                  >
                    {item.label}
                  </motion.button>
                ))}
              </div>

              {chatError && (
                <p
                  role="alert"
                  className="text-xs text-[#DC2626] dark:text-[#F87171] font-semibold"
                >
                  {chatError}
                </p>
              )}

              <form onSubmit={handleSubmit} className="flex items-center gap-2">
                <label htmlFor="floating-club-chat-input" className="sr-only">
                  {isEn
                    ? 'Ask BWAN CLUB Assistant a question'
                    : 'Nhập câu hỏi cho Trợ lý BWAN CLUB'}
                </label>
                <input
                  id="floating-club-chat-input"
                  data-testid="floating-chat-input"
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={
                    isEn
                      ? 'Ask about projects, roadmap, or chemistry...'
                      : 'Hỏi về dự án, lộ trình hoặc Hóa học...'
                  }
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-full bg-[#F8F9FA] dark:bg-[#0D0C1D] border border-[#DBD8D0] dark:border-[#6C63FF]/35 text-[13.5px] text-[#1F1F2E] dark:text-white placeholder-[#8B8FA3] focus:outline-none focus:border-[#6C63FF] transition-colors"
                />
                <motion.button
                  type="submit"
                  data-testid="floating-chat-send-btn"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.95 }}
                  disabled={loading}
                  aria-label={isEn ? 'Send message' : 'Gửi tin nhắn'}
                  className="inline-flex items-center justify-center h-10 w-10 rounded-full google-one-chem-btn disabled:opacity-60 cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                </motion.button>
              </form>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating Launcher Button */}
      <motion.button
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
        whileHover={{ scale: 1.04, y: -2 }}
        whileTap={{ scale: 0.96 }}
        onClick={() => setIsOpen((prev) => !prev)}
        className="inline-flex items-center gap-2.5 pl-4 pr-5 py-3 rounded-full google-one-chem-btn shadow-xl shadow-[#6C63FF]/30 text-sm font-bold cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6C63FF]"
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
  );
};
