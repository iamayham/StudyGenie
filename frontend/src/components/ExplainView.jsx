import { useAppLanguage } from "../i18n/language";
import FormattedText from "./FormattedText";

export default function ExplainView({ explanation, loading }) {
  const { isArabic } = useAppLanguage();
  const t = isArabic
    ? { empty: "ابدأ بكتابة سؤالك ✨", title: "الشرح" }
    : { empty: "Start by asking something ✨", title: "Explanation" };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <div className="animate-pulse space-y-3">
          <div className="h-5 w-1/3 rounded bg-slate-200" />
          <div className="h-4 w-full rounded bg-slate-200" />
          <div className="h-4 w-11/12 rounded bg-slate-200" />
          <div className="h-4 w-10/12 rounded bg-slate-200" />
          <div className="h-4 w-full rounded bg-slate-200" />
        </div>
      </div>
    );
  }

  if (!explanation) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-10 text-center text-slate-500">
        <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-violet-100 text-violet-600">
          ✨
        </div>
        {t.empty}
      </div>
    );
  }

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
      <h2 className="mb-4 text-lg font-semibold text-slate-900">{t.title}</h2>
      <FormattedText text={explanation} className="text-[15px] leading-8 text-slate-700" />
    </article>
  );
}
