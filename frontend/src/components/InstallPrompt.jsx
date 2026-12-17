import { useEffect, useState } from "react";
import { useAppLanguage } from "../i18n/language";

const COPY = {
  en: {
    message: "Install StudyGenie for faster access",
    later: "Later",
    install: "Install",
  },
  ar: {
    message: "ثبّت StudyGenie للوصول بشكل أسرع",
    later: "لاحقًا",
    install: "تثبيت",
  },
};

export default function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [visible, setVisible] = useState(false);
  const { isArabic, dir } = useAppLanguage();
  const t = isArabic ? COPY.ar : COPY.en;

  useEffect(() => {
    const handleBeforeInstallPrompt = (event) => {
      event.preventDefault();
      setDeferredPrompt(event);
      setVisible(true);
    };

    const handleAppInstalled = () => {
      setVisible(false);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      dir={dir}
      className="fixed inset-x-3 bottom-[calc(176px+env(safe-area-inset-bottom))] z-50 md:inset-x-auto md:bottom-[190px] md:end-6 md:w-auto"
    >
      <div className="flex items-center justify-between gap-3 rounded-xl border border-violet-200 bg-white px-4 py-3 shadow-lg">
        <p className="text-sm font-medium text-slate-700">{t.message}</p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setVisible(false)}
            className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100"
          >
            {t.later}
          </button>
          <button
            type="button"
            onClick={handleInstall}
            className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700"
          >
            {t.install}
          </button>
        </div>
      </div>
    </div>
  );
}
