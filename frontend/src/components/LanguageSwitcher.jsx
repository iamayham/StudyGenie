import { useLocation } from "react-router-dom";
import { useAppLanguage } from "../i18n/language";

export default function LanguageSwitcher() {
  const { pathname } = useLocation();
  const { isArabic, setLanguage } = useAppLanguage();

  // Landing page already has an in-header language switcher.
  if (pathname === "/") return null;

  return (
    <div className="fixed right-3 top-3 z-40 inline-flex items-center rounded-lg border border-slate-200 bg-white p-1 shadow-sm">
      <button
        type="button"
        onClick={() => setLanguage("en")}
        className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
          !isArabic
            ? "bg-violet-600 text-white"
            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLanguage("ar")}
        className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
          isArabic
            ? "bg-violet-600 text-white"
            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
        }`}
      >
        عربي
      </button>
    </div>
  );
}
