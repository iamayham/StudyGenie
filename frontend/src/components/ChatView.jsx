import { useAppLanguage } from "../i18n/language";

export default function ChatView({ messages, loading, renderBubble, onSuggestion }) {
  const { isArabic } = useAppLanguage();
  const t = isArabic
    ? {
        empty: "ابدأ بكتابة سؤالك ✨",
        title: "كيف أساعدك في دراستك اليوم؟",
        subtitle: "اكتب سؤالك أو اختر أحد الأمثلة.",
        suggestions: [
          "اشرح لي الفرق بين SQL وNoSQL",
          "ساعدني أراجع لاختبار قواعد البيانات",
          "ما هي أفضل طريقة لحفظ المعلومات؟",
          "بسّط لي مفهوم الخوارزمية",
        ],
        typing: "StudyGenie يكتب الآن...",
      }
    : {
        empty: "Start by asking something ✨",
        title: "How can I help you study today?",
        subtitle: "Type a question or pick an example.",
        suggestions: [
          "Explain the difference between SQL and NoSQL",
          "Help me review for my databases exam",
          "What is the best way to memorize facts?",
          "Explain recursion with a simple example",
        ],
        typing: "StudyGenie is typing...",
      };

  if (!messages.length) {
    return (
      <div className="flex min-h-[55vh] flex-col items-center justify-center px-2 py-8 text-center">
        <img src="/branding/icon-app.png" alt="" className="mb-4 h-14 w-14 rounded-2xl shadow-md shadow-violet-200" />
        <h2 className="text-xl font-bold text-slate-900 md:text-2xl">{t.title}</h2>
        <p className="mt-1 text-sm text-slate-500">{t.subtitle}</p>
        {onSuggestion && (
          <div className="mt-6 grid w-full max-w-xl gap-2 sm:grid-cols-2">
            {t.suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => onSuggestion(suggestion)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-start text-sm text-slate-700 shadow-sm transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-800"
                dir="auto"
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {messages.map((message) => renderBubble(message))}
      {loading && (
        <div className="flex justify-start">
          <div className="flex items-end gap-2">
            <img src="/branding/icon-app.png" alt="" className="h-8 w-8 rounded-lg shadow-sm" />
            <div className="inline-flex items-center gap-2 rounded-2xl rounded-ss-md border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
              <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-violet-500 [animation-delay:-0.2s]" />
              <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-violet-500 [animation-delay:-0.1s]" />
              <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-violet-500" />
              {t.typing}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
