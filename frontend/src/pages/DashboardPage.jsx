import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { chatWithAI, getExplanation, getQuiz, getSummary } from "../api/ai";
import ChatView from "../components/ChatView";
import FormattedText from "../components/FormattedText";
import {
  CheckIcon,
  CopyIcon,
  MenuIcon,
  MODE_ICONS,
  PencilIcon,
  PlusIcon,
  SendIcon,
  TrashIcon,
} from "../components/ModeIcons";
import ExplainView from "../components/ExplainView";
import QuizView from "../components/QuizView";
import SummaryView from "../components/SummaryView";
import { useAppLanguage } from "../i18n/language";

const getUserStorageScope = () => {
  const storedUser = localStorage.getItem("user");
  if (storedUser) {
    try {
      const parsedUser = JSON.parse(storedUser);
      if (parsedUser?.id) return parsedUser.id;
    } catch (error) {
      console.error("Failed to parse stored user:", error);
    }
  }

  const persistedUserId = localStorage.getItem("userId");
  if (persistedUserId) return persistedUserId;

  const token = localStorage.getItem("token");
  if (token) {
    try {
      const payloadPart = token.split(".")[1];
      const normalized = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
      const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
      const payload = JSON.parse(atob(padded));
      if (payload?.id) return payload.id;
      if (payload?.sub) return payload.sub;
    } catch (error) {
      console.error("Failed to parse token payload:", error);
    }
  }

  return localStorage.getItem("userName") || "guest";
};

const DEFAULT_CHAT_TITLE = "New Chat";

const createNewChat = () => ({
  id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  title: DEFAULT_CHAT_TITLE,
  chatMessages: [],
  summary: "",
  explanation: "",
  quizRaw: "",
  quizQuestions: [],
});

const isValidQuizQuestion = (question) =>
  !!question &&
  typeof question.question === "string" &&
  !/answer\s*:/i.test(question.question) &&
  Array.isArray(question.options) &&
  question.options.length === 4 &&
  question.options.every(
    (option) => typeof option === "string" && option.trim() && !/^answer\s*:/i.test(option)
  ) &&
  Number.isInteger(question.correctIndex) &&
  question.correctIndex >= 0 &&
  question.correctIndex < 4;

const normalizeStoredChats = (storedChats) =>
  storedChats.map((chat) => {
    const safeChat = {
      ...createNewChat(),
      ...chat,
    };

    const normalizedQuizQuestions = Array.isArray(safeChat.quizQuestions)
      ? safeChat.quizQuestions.filter(isValidQuizQuestion)
      : [];

    return {
      ...safeChat,
      quizQuestions: normalizedQuizQuestions,
      quizRaw: normalizedQuizQuestions.length ? safeChat.quizRaw : "",
      chatMessages: Array.isArray(safeChat.chatMessages) ? safeChat.chatMessages : [],
    };
  });

const parseQuizQuestions = (quizText) => {
  if (!quizText?.trim()) return [];

  const cleanLine = (line) =>
    line
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/^#+\s*/g, "")
      .trim();

  const rawBlocks = quizText
    .split(/\n(?=\s*(?:\d+[\).\s]|q(?:uestion)?\s*\d*[:.)\s]))/i)
    .map((block) => block.trim())
    .filter(Boolean);

  const parsed = rawBlocks
    .map((block, blockIdx) => {
      const lines = block.split("\n").map((line) => cleanLine(line)).filter(Boolean);
      if (!lines.length) return null;

      const question = lines[0].replace(/^(?:\d+[\).\s]+|q(?:uestion)?\s*\d*[:.)\s]+)/i, "").trim();
      const options = [];
      let correctIndex = -1;

      lines.slice(1).forEach((line) => {
        const optionMatch = line.match(/^([a-d])[\]\).:\-\s]+(.+)$/i);
        const answerMatch = line.match(/^answer\s*[:\-]\s*([a-d]|.+)$/i);

        if (optionMatch) {
          options.push(optionMatch[2].trim());
        } else if (answerMatch) {
          const value = answerMatch[1].trim();
          const letterMatch = value.match(/^[a-d]$/i);
          if (letterMatch) {
            correctIndex = letterMatch[0].toUpperCase().charCodeAt(0) - 65;
          } else {
            const textIndex = options.findIndex(
              (option) => option.toLowerCase() === value.toLowerCase()
            );
            if (textIndex >= 0) correctIndex = textIndex;
          }
        }
      });

      if (!question) return null;
      if (options.length < 2) return null;

      if (correctIndex < 0 || correctIndex >= options.length) {
        correctIndex = 0;
      }

      return {
        id: `q-${blockIdx}-${Math.random().toString(36).slice(2, 7)}`,
        question,
        options,
        correctIndex,
      };
    })
    .filter(Boolean);

  return parsed;
};

function Sidebar({
  chats,
  activeChatId,
  onSelectChat,
  onDeleteChat,
  onCreateChat,
  onLogout,
  userName,
  sidebarOpen,
  setSidebarOpen,
  onRenameChat,
  loading,
  t,
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);
  const { isArabic, setLanguage } = useAppLanguage();
  const storedUserRaw = localStorage.getItem("user");
  let storedUser = null;

  try {
    storedUser = storedUserRaw ? JSON.parse(storedUserRaw) : null;
  } catch (error) {
    console.error("Failed to parse stored user in sidebar:", error);
  }

  const profileName = storedUser?.name?.trim() || "";
  const profileEmail = storedUser?.email?.trim() || "";
  const profileLabel = profileName || profileEmail || userName;
  const avatarLetter = (profileName || profileEmail || "U").charAt(0).toUpperCase();

  useEffect(() => {
    if (!profileOpen) return undefined;

    const handleOutsideClick = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [profileOpen]);

  const handleLogoutClick = () => {
    setProfileOpen(false);
    onLogout();
  };

  return (
    <aside
      className={`absolute inset-y-0 start-0 z-30 flex h-full w-[85%] max-w-xs flex-col border-e border-slate-200 bg-white p-4 shadow-xl transition-transform duration-300 ease-out lg:static lg:z-auto lg:w-72 lg:max-w-none lg:translate-x-0 lg:shadow-none ${
        sidebarOpen ? "translate-x-0" : "-translate-x-full rtl:translate-x-full"
      }`}
    >
      <div className="mb-5 flex items-center gap-3 px-1">
        <img
          src="/branding/icon-app.png"
          alt="StudyGenie icon"
          className="h-10 w-10 rounded-xl shadow-sm"
        />
        <div className="min-w-0">
          <p className="text-lg font-bold leading-tight text-slate-900">StudyGenie</p>
          <p className="truncate text-xs text-slate-500">{t.tagline}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          onCreateChat();
          setSidebarOpen(false);
        }}
        className="mb-5 inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-sm shadow-violet-200 transition-all duration-200 hover:bg-violet-700 hover:shadow-md focus:outline-none focus:ring-4 focus:ring-violet-100"
      >
        <PlusIcon />
        {t.newChat}
      </button>

      <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{t.recentChats}</p>
      <div className="-mx-1 flex-1 space-y-1 overflow-y-auto px-1">
        {chats.map((chat) => {
          const isActive = chat.id === activeChatId;
          return (
            <div
              key={chat.id}
              className={`group flex items-center gap-1 rounded-xl px-1 transition ${
                isActive ? "bg-violet-50 ring-1 ring-violet-200" : "hover:bg-slate-50"
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  onSelectChat(chat.id);
                  setSidebarOpen(false);
                }}
                className={`min-w-0 flex-1 truncate rounded-lg px-2 py-2.5 text-start text-sm ${
                  isActive ? "font-semibold text-violet-800" : "text-slate-600"
                }`}
                title={chat.title}
                dir="auto"
              >
                {chat.title}
              </button>
              <button
                type="button"
                onClick={() => onRenameChat(chat.id)}
                disabled={loading}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-white hover:text-violet-700 disabled:opacity-40 lg:opacity-0 lg:group-hover:opacity-100 lg:focus:opacity-100"
                aria-label={`Rename ${chat.title}`}
                title={t.renameChat}
              >
                <PencilIcon />
              </button>
              <button
                type="button"
                onClick={() => onDeleteChat(chat.id)}
                disabled={loading}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-white hover:text-rose-600 disabled:opacity-40 lg:opacity-0 lg:group-hover:opacity-100 lg:focus:opacity-100"
                aria-label={`Delete ${chat.title}`}
                title={t.deleteChat}
              >
                <TrashIcon />
              </button>
            </div>
          );
        })}
      </div>

      <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-medium text-slate-500">{t.language}</span>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setLanguage("en")}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                !isArabic ? "bg-white text-violet-700 shadow-sm" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage("ar")}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                isArabic ? "bg-white text-violet-700 shadow-sm" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              عربي
            </button>
          </div>
        </div>

        {storedUser && (
          <div ref={profileRef} className="relative">
            <button
              type="button"
              aria-label="Open profile menu"
              onClick={() => setProfileOpen((prev) => !prev)}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-start transition-all hover:border-violet-200 hover:bg-violet-50/50"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-500 text-sm font-semibold text-white">
                  {avatarLetter}
                </div>
                <span className="truncate text-sm font-medium text-slate-700">{profileLabel}</span>
              </div>
              <span className="text-[10px] text-slate-400">{profileOpen ? "▲" : "▼"}</span>
            </button>

            <div
              className={`absolute bottom-14 left-0 right-0 z-20 origin-bottom rounded-xl border border-slate-200 bg-white p-3 shadow-lg transition-all duration-150 ${
                profileOpen
                  ? "pointer-events-auto scale-100 opacity-100"
                  : "pointer-events-none scale-95 opacity-0"
              }`}
            >
              <div className="space-y-1 pb-2">
                <p className="truncate text-sm font-semibold text-slate-900">{profileName || t.user}</p>
                <p className="truncate text-xs text-slate-500">{profileEmail || t.noEmail}</p>
              </div>
              <div className="my-2 h-px bg-slate-200" />
              <button
                type="button"
                onClick={handleLogoutClick}
                className="w-full rounded-lg px-3 py-2 text-start text-sm font-medium text-rose-600 transition hover:bg-rose-50"
              >
                {t.logout}
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

function ChatBubble({ message, t }) {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch (error) {
      console.error("Copy failed:", error);
    }
  };

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div className={`flex min-w-0 max-w-full items-start gap-2.5 ${isUser ? "flex-row-reverse" : "flex-row"}`}>
        {!isUser && (
          <img
            src="/branding/icon-app.png"
            alt="StudyGenie"
            className="mt-0.5 h-8 w-8 shrink-0 rounded-lg shadow-sm"
          />
        )}
        <div
          className={`min-w-0 max-w-[calc(100vw-5.5rem)] break-words rounded-2xl px-4 py-3 text-[15px] leading-relaxed md:max-w-2xl ${
            isUser
              ? "rounded-se-md bg-violet-600 text-white shadow-sm shadow-violet-200"
              : "rounded-ss-md border border-slate-200 bg-white text-slate-800 shadow-sm"
          }`}
        >
          {isUser ? (
            <span className="whitespace-pre-wrap" dir="auto">
              {message.content}
            </span>
          ) : (
            <FormattedText text={message.content} />
          )}
          {!isUser && (
            <button
              type="button"
              onClick={handleCopy}
              className="mt-2 inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-slate-400 transition hover:bg-slate-100 hover:text-violet-700 focus:outline-none focus:ring-2 focus:ring-violet-200"
            >
              {copied ? <CheckIcon /> : <CopyIcon />}
              {copied ? t.copied : t.copy}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

const getModes = (t) => [
  { key: "chat", label: t.chatMode },
  { key: "explain", label: t.explainMode },
  { key: "summary", label: t.summaryMode },
  { key: "quiz", label: t.quizMode },
];

function ModeSelector({ mode, onChange, loading, t }) {
  return (
    <div className="mb-2 hidden items-center gap-1 rounded-xl bg-slate-100 p-1 md:inline-flex">
      {getModes(t).map((item) => {
        const Icon = MODE_ICONS[item.key];
        const isActive = mode === item.key;
        return (
          <button
            key={item.key}
            type="button"
            disabled={loading}
            onClick={() => onChange(item.key)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-violet-300 disabled:cursor-not-allowed disabled:opacity-50 ${
              isActive ? "bg-white text-violet-700 shadow-sm" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

function MobileBottomNav({ mode, onChange, loading, t }) {
  return (
    <nav className="shrink-0 border-t border-slate-200 bg-white px-2 pb-[calc(6px+env(safe-area-inset-bottom))] pt-1.5 md:hidden">
      <div className="mx-auto grid max-w-xl grid-cols-4 gap-1">
        {getModes(t).map((item) => {
          const Icon = MODE_ICONS[item.key];
          const isActive = mode === item.key;
          return (
            <button
              key={item.key}
              type="button"
              disabled={loading}
              onClick={() => onChange(item.key)}
              className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] font-semibold transition ${
                isActive ? "bg-violet-50 text-violet-700" : "text-slate-500 active:bg-slate-100"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function ChatComposer({ mode, input, onInputChange, onSend, loading, t }) {
  return (
    <div className="shrink-0 border-t border-slate-200 bg-white/90 px-3 pb-3 pt-2.5 backdrop-blur md:px-6 md:pb-4 md:pt-3">
      <div className="mx-auto max-w-3xl">
        <ModeSelector mode={mode} onChange={onInputChange.mode} loading={loading} t={t} />
        <div className="flex items-end gap-2 rounded-2xl border border-slate-300 bg-white p-1.5 shadow-sm transition focus-within:border-violet-400 focus-within:ring-4 focus-within:ring-violet-100">
          <textarea
            value={input}
            onChange={(e) => onInputChange.text(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (!loading) onSend();
              }
            }}
            rows={mode === "chat" ? 1 : 2}
            disabled={loading}
            dir="auto"
            placeholder={
              mode === "summary"
                ? t.summaryPlaceholder
                : mode === "quiz"
                  ? t.quizPlaceholder
                  : mode === "explain"
                    ? t.explainPlaceholder
                    : t.chatPlaceholder
            }
            className="max-h-40 min-h-[44px] flex-1 resize-none bg-transparent px-2.5 py-2.5 text-[15px] text-slate-800 placeholder:text-slate-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          />
          <button
            type="button"
            onClick={onSend}
            disabled={loading || !input.trim()}
            aria-label={t.send}
            title={t.send}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white shadow-sm transition-all hover:bg-violet-700 focus:outline-none focus:ring-2 focus:ring-violet-300 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
          >
            <SendIcon className="h-5 w-5 rtl:-scale-x-100" />
            <span className="sr-only">{t.send}</span>
          </button>
        </div>
        <p className="mt-1.5 hidden text-center text-[11px] text-slate-400 md:block">{t.hint}</p>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { isArabic, dir } = useAppLanguage();
  const navigate = useNavigate();
  const userName = (() => {
    try {
      const storedUser = localStorage.getItem("user");
      if (storedUser) {
        const parsed = JSON.parse(storedUser);
        if (parsed?.name) return parsed.name;
      }
    } catch (error) {
      console.error("Failed to read stored user name:", error);
    }
    return localStorage.getItem("userName") || "Learner";
  })();
  const userStorageScope = useMemo(() => getUserStorageScope(), []);
  const storageKeys = useMemo(
    () => ({
      chats: `studygenie_chats_${userStorageScope}`,
      activeChatId: `studygenie_active_chat_id_${userStorageScope}`,
      mode: `studygenie_mode_${userStorageScope}`,
    }),
    [userStorageScope]
  );

  const [mode, setMode] = useState("summary");
  const [input, setInput] = useState("");
  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState("");
  const [loadingAction, setLoadingAction] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isStorageReady, setIsStorageReady] = useState(false);
  const messagesEndRef = useRef(null);
  const t = isArabic
    ? {
        newChat: "محادثة جديدة",
        tagline: "مساعدك الذكي للدراسة",
        recentChats: "المحادثات",
        language: "اللغة",
        hint: "اضغط Enter للإرسال، وShift+Enter لسطر جديد",
        chatDesc: "اسأل أي سؤال وتابع المحادثة",
        explainDesc: "شرح مبسّط لأي موضوع",
        summaryDesc: "حوّل النص الطويل إلى نقاط مختصرة",
        quizDesc: "اختبر نفسك بأسئلة من محتواك",
        delete: "حذف",
        deleteChat: "حذف المحادثة",
        rename: "إعادة تسمية",
        renameChat: "إعادة تسمية المحادثة",
        user: "مستخدم",
        noEmail: "لا يوجد بريد إلكتروني",
        logout: "تسجيل الخروج",
        copied: "تم النسخ!",
        copy: "نسخ",
        mode: "الوضع",
        summaryMode: "ملخص",
        quizMode: "اختبار",
        explainMode: "شرح",
        chatMode: "دردشة",
        summaryPlaceholder: "ألصق محتوى لتلخيصه...",
        quizPlaceholder: "ألصق محتوى لإنشاء اختبار...",
        explainPlaceholder: "ألصق موضوعًا تريد شرحه...",
        chatPlaceholder: "اسأل StudyGenie أي شيء...",
        send: "إرسال",
        renamePrompt: "إعادة تسمية المحادثة",
        emptyInput: "يرجى كتابة رسالة أولًا.",
        genericError: "حدث خطأ ما. حاول مرة أخرى.",
        aiUnavailableError: "خدمة الذكاء الاصطناعي غير متاحة الآن. حاول مرة أخرى بعد قليل.",
        aiTimeoutError: "استغرق الذكاء الاصطناعي وقتًا طويلًا في الرد. حاول مرة أخرى.",
        aiRateLimitError: "أرسلت طلبات كثيرة بسرعة. انتظر دقيقة ثم حاول مرة أخرى.",
        aiDailyLimitError: "وصلت إلى حد الاستخدام اليومي. عد غدًا من فضلك.",
        inputTooLongError: "النص طويل جدًا. اختصره ثم حاول مرة أخرى.",
        sessionExpiredError: "انتهت جلستك. سجّل الدخول مرة أخرى.",
        networkError: "تعذر الاتصال بالخادم. تحقق من اتصالك بالإنترنت.",
        openSidebar: "فتح الشريط الجانبي",
        closeSidebar: "إغلاق الشريط الجانبي",
        thinking: "StudyGenie يفكر الآن...",
        clearConversation: "مسح المحادثة",
      }
    : {
        newChat: "New chat",
        tagline: "Your AI study assistant",
        recentChats: "Chats",
        language: "Language",
        hint: "Press Enter to send, Shift+Enter for a new line",
        chatDesc: "Ask anything and keep the conversation going",
        explainDesc: "Simple explanations of any topic",
        summaryDesc: "Turn long text into key points",
        quizDesc: "Test yourself on your own material",
        delete: "Delete",
        deleteChat: "Delete chat",
        rename: "Rename",
        renameChat: "Rename chat",
        user: "User",
        noEmail: "No email",
        logout: "Logout",
        copied: "Copied!",
        copy: "Copy",
        mode: "Mode",
        summaryMode: "Summary",
        quizMode: "Quiz",
        explainMode: "Explain",
        chatMode: "Chat",
        summaryPlaceholder: "Paste content to summarize...",
        quizPlaceholder: "Paste content to generate a quiz...",
        explainPlaceholder: "Paste a topic you want explained...",
        chatPlaceholder: "Ask StudyGenie anything...",
        send: "Send",
        renamePrompt: "Rename chat",
        emptyInput: "Please type a message first.",
        genericError: "Something went wrong. Please try again.",
        aiUnavailableError: "The AI service is unavailable right now. Please try again in a moment.",
        aiTimeoutError: "The AI took too long to respond. Please try again.",
        aiRateLimitError: "You are sending requests too quickly. Please wait a minute and try again.",
        aiDailyLimitError: "You have reached today's usage limit. Please come back tomorrow.",
        inputTooLongError: "Your text is too long. Please shorten it and try again.",
        sessionExpiredError: "Your session has expired. Please log in again.",
        networkError: "Could not reach the server. Please check your connection.",
        openSidebar: "Open sidebar",
        closeSidebar: "Close sidebar",
        thinking: "StudyGenie is thinking...",
        clearConversation: "Clear conversation",
      };

  const activeChat = useMemo(
    () => chats.find((chat) => chat.id === activeChatId) || chats[0],
    [chats, activeChatId]
  );

  const getChatsFromStorage = () => {
    const candidateKeys = [
      storageKeys.chats,
      // Legacy unscoped key used in earlier builds.
      "studygenie_chats",
      // Legacy username-scoped key fallback.
      `studygenie_chats_${userName}`,
    ];

    for (const key of candidateKeys) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          // Migrate legacy key data into current user-scoped key.
          if (key !== storageKeys.chats) {
            localStorage.setItem(storageKeys.chats, raw);
          }
          return normalizeStoredChats(parsed);
        }
      } catch (error) {
        console.error(`Failed to parse chats from key ${key}:`, error);
      }
    }

    return [];
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [activeChat?.chatMessages, activeChat?.summary, activeChat?.explanation, activeChat?.quizRaw, loadingAction]);

  useEffect(() => {
    setIsStorageReady(false);
    try {
      const nextChats = getChatsFromStorage();
      setChats(nextChats);

      const savedActiveChatId = localStorage.getItem(storageKeys.activeChatId) || "";
      setActiveChatId(savedActiveChatId);

      const savedMode = localStorage.getItem(storageKeys.mode) || "summary";
      setMode(savedMode);
      setInput("");
      setError("");
    } catch (error) {
      console.error("Failed to restore user-scoped chat state:", error);
      setChats([]);
      setActiveChatId("");
      setMode("summary");
    } finally {
      setIsStorageReady(true);
    }
  }, [storageKeys]);

  useEffect(() => {
    if (!isStorageReady) return;
    localStorage.setItem(storageKeys.chats, JSON.stringify(chats));
  }, [chats, storageKeys, isStorageReady]);

  useEffect(() => {
    if (!isStorageReady) return;
    if (activeChatId) {
      localStorage.setItem(storageKeys.activeChatId, activeChatId);
    }
  }, [activeChatId, storageKeys, isStorageReady]);

  useEffect(() => {
    if (!isStorageReady) return;
    localStorage.setItem(storageKeys.mode, mode);
  }, [mode, storageKeys, isStorageReady]);

  useEffect(() => {
    if (!activeChat || !chats.length) {
      setActiveChatId(chats[0]?.id || "");
    }
  }, [activeChat, chats]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/");
  };

  const createChat = () => {
    const newChat = createNewChat();
    setChats((prev) => [...prev, newChat]);
    setActiveChatId(newChat.id);
    setError("");
  };

  const renameChat = (chatId) => {
    const target = chats.find((chat) => chat.id === chatId);
    if (!target) return;
    const nextTitle = window.prompt(t.renamePrompt, target.title);
    if (!nextTitle?.trim()) return;
    setChats((prev) =>
      prev.map((chat) => (chat.id === chatId ? { ...chat, title: nextTitle.trim() } : chat))
    );
  };

  const deleteChat = (chatId) => {
    setChats((prev) => {
      const filtered = prev.filter((chat) => chat.id !== chatId);
      if (chatId === activeChatId) {
        setActiveChatId(filtered[0]?.id || "");
      }
      return filtered;
    });
  };

  const clearConversation = () => {
    if (!activeChat) return;
    updateChatData(activeChat.id, (chat) => ({
      ...chat,
      chatMessages: [],
      summary: "",
      explanation: "",
      quizRaw: "",
      quizQuestions: [],
    }));
  };

  // Name a chat from its first prompt only while it still has the default name,
  // so a later prompt or another mode never overwrites a name the user set.
  const autoTitle = (chat, text) => {
    const hasDefaultTitle = !chat.title || chat.title === DEFAULT_CHAT_TITLE;
    const nextTitle = (text || "").trim().slice(0, 28);
    return hasDefaultTitle && nextTitle ? nextTitle : chat.title;
  };

  const updateChatMessages = (chatId, updater) => {
    setChats((prev) =>
      prev.map((chat) => {
        if (chat.id !== chatId) return chat;
        const updatedMessages = updater(chat.chatMessages);
        const firstUserMessage = updatedMessages.find((message) => message.role === "user");
        return {
          ...chat,
          chatMessages: updatedMessages,
          title: autoTitle(chat, firstUserMessage?.content),
        };
      })
    );
  };

  const updateChatData = (chatId, updater) => {
    setChats((prev) =>
      prev.map((chat) => {
        if (chat.id !== chatId) return chat;
        return updater(chat);
      })
    );
  };

  const getErrorMessage = (err) => {
    const status = err?.response?.status;
    const code = err?.response?.data?.code;
    if (!err?.response) return t.networkError;
    if (status === 401) return t.sessionExpiredError;
    if (code === "AI_DAILY_LIMIT") return t.aiDailyLimitError;
    if (code === "AI_RATE_LIMIT" || status === 429) return t.aiRateLimitError;
    if (code === "AI_TIMEOUT" || status === 504) return t.aiTimeoutError;
    if (code === "INPUT_TOO_LONG" || status === 413) return t.inputTooLongError;
    if (code?.startsWith?.("AI_") || status === 502 || status === 503) return t.aiUnavailableError;
    return t.genericError;
  };

  const sendMessage = async () => {
    if (!input.trim()) {
      setError(t.emptyInput);
      return;
    }

    const userText = input.trim();
    let chatId = activeChat?.id;
    if (!chatId) {
      const newChat = createNewChat();
      setChats((prev) => [...prev, newChat]);
      setActiveChatId(newChat.id);
      chatId = newChat.id;
    }
    setError("");
    setLoadingAction(true);
    setInput("");
    if (mode === "chat") {
      updateChatMessages(chatId, (prevMessages) => [
        ...prevMessages,
        { id: crypto.randomUUID(), role: "user", content: userText, mode },
      ]);
    }

    try {
      let responseText = "";
      if (mode === "summary") {
        const data = await getSummary(userText);
        responseText = data.summary;
        updateChatData(chatId, (chat) => ({
          ...chat,
          summary: responseText,
          title: autoTitle(chat, userText),
        }));
      } else if (mode === "quiz") {
        const data = await getQuiz(userText);
        responseText = data.quiz;
        updateChatData(chatId, (chat) => ({
          ...chat,
          quizRaw: responseText,
          quizQuestions: parseQuizQuestions(responseText),
          title: autoTitle(chat, userText),
        }));
      } else if (mode === "explain") {
        const data = await getExplanation(userText);
        responseText = data.explanation;
        updateChatData(chatId, (chat) => ({
          ...chat,
          explanation: responseText,
          title: autoTitle(chat, userText),
        }));
      } else {
        const history = (activeChat?.chatMessages || []).map((message) => ({
          role: message.role,
          content: message.content,
        }));
        const data = await chatWithAI(userText, history);
        responseText = data.answer;
        updateChatMessages(chatId, (prevMessages) => [
          ...prevMessages,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            content: responseText,
            mode,
          },
        ]);
      }

      await new Promise((resolve) => setTimeout(resolve, 300));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoadingAction(false);
    }
  };

  if (!isStorageReady) {
    return (
      <div dir={dir} className="flex min-h-[100dvh] items-center justify-center bg-slate-100 px-4">
        <div className="w-full max-w-2xl space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="h-6 w-32 animate-pulse rounded bg-slate-200" />
          <div className="h-20 w-full animate-pulse rounded-xl bg-slate-200" />
          <div className="h-20 w-full animate-pulse rounded-xl bg-slate-200" />
          <div className="h-14 w-full animate-pulse rounded-xl bg-slate-200" />
        </div>
      </div>
    );
  }

  const modeMeta = {
    chat: { label: t.chatMode, desc: t.chatDesc },
    explain: { label: t.explainMode, desc: t.explainDesc },
    summary: { label: t.summaryMode, desc: t.summaryDesc },
    quiz: { label: t.quizMode, desc: t.quizDesc },
  };
  const CurrentModeIcon = MODE_ICONS[mode] || MODE_ICONS.chat;
  const sidebarProps = {
    chats,
    activeChatId,
    onSelectChat: setActiveChatId,
    onDeleteChat: deleteChat,
    onRenameChat: renameChat,
    onCreateChat: createChat,
    onLogout: handleLogout,
    userName,
    setSidebarOpen,
    loading: loadingAction,
    t,
  };

  return (
    <div dir={dir} className="flex h-[100dvh] overflow-hidden bg-slate-50">
      <div className={`fixed inset-0 z-30 lg:hidden ${sidebarOpen ? "" : "pointer-events-none"}`}>
        <button
          type="button"
          aria-label={t.closeSidebar}
          onClick={() => setSidebarOpen(false)}
          className={`absolute inset-0 bg-slate-900/40 transition-opacity duration-300 ${
            sidebarOpen ? "opacity-100" : "opacity-0"
          }`}
        />
        <Sidebar {...sidebarProps} sidebarOpen={sidebarOpen} />
      </div>

      <div className="hidden h-full lg:flex">
        <Sidebar {...sidebarProps} sidebarOpen />
      </div>

      <main className="flex h-full min-w-0 flex-1 flex-col bg-gradient-to-b from-violet-50/70 via-slate-50 to-slate-50">
        <header className="flex shrink-0 items-center gap-3 border-b border-slate-200 bg-white/80 px-3 py-2.5 backdrop-blur md:px-6 md:py-3">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label={t.openSidebar}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 lg:hidden"
          >
            <MenuIcon />
          </button>
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 sm:inline-flex">
              <CurrentModeIcon />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900 md:text-base">{modeMeta[mode]?.label}</p>
              <p className="truncate text-xs text-slate-500">{modeMeta[mode]?.desc}</p>
            </div>
          </div>
          <div className="ms-auto flex items-center gap-2">
            {loadingAction && (
              <span className="hidden items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1 text-xs font-medium text-violet-700 sm:inline-flex">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-500" />
                {t.thinking}
              </span>
            )}
            <button
              type="button"
              onClick={clearConversation}
              disabled={loadingAction || !activeChat}
              title={t.clearConversation}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 shadow-sm transition-all hover:border-rose-200 hover:text-rose-600 focus:outline-none focus:ring-2 focus:ring-violet-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <TrashIcon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.clearConversation}</span>
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-3xl space-y-4 px-3 py-4 md:px-6 md:py-6">
            {error && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700"
              >
                {error}
              </p>
            )}

            {mode === "summary" && (
              <SummaryView summary={activeChat?.summary || ""} loading={loadingAction} />
            )}
            {mode === "quiz" && (
              <QuizView questions={activeChat?.quizQuestions || []} loading={loadingAction} />
            )}
            {mode === "explain" && (
              <ExplainView explanation={activeChat?.explanation || ""} loading={loadingAction} />
            )}
            {mode === "chat" && (
              <ChatView
                messages={activeChat?.chatMessages || []}
                loading={loadingAction}
                onSuggestion={setInput}
                renderBubble={(message) => <ChatBubble key={message.id} message={message} t={t} />}
              />
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        <ChatComposer
          mode={mode}
          input={input}
          loading={loadingAction}
          onSend={sendMessage}
          onInputChange={{ text: setInput, mode: setMode }}
          t={t}
        />
        <MobileBottomNav mode={mode} onChange={setMode} loading={loadingAction} t={t} />
      </main>
    </div>
  );
}
