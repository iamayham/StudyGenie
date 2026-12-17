import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthForm from "../components/AuthForm";
import { registerUser } from "../api/auth";
import { useAppLanguage } from "../i18n/language";

export default function RegisterPage() {
  const navigate = useNavigate();
  const { isArabic, dir } = useAppLanguage();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const t = isArabic
    ? {
        fallbackRegister: "فشل إنشاء الحساب. حاول مرة أخرى.",
        fallbackServer: "تعذر الاتصال بالخادم. حاول مرة أخرى.",
        title: "أنشئ حسابك",
        subtitle: "ابدأ التعلّم بذكاء أكثر مع StudyGenie.",
        haveAccount: "لديك حساب بالفعل؟",
        login: "تسجيل الدخول",
      }
    : {
        fallbackRegister: "Registration failed. Please try again.",
        fallbackServer: "Cannot reach server. Please try again.",
        title: "Create your account",
        subtitle: "Start learning smarter with StudyGenie.",
        haveAccount: "Already have an account?",
        login: "Log in",
      };

  const handleRegister = async ({ name, email, password }) => {
    setError("");
    setLoading(true);
    try {
      const data = await registerUser({ name, email, password });
      localStorage.setItem("user", JSON.stringify(data.user));
      localStorage.setItem("token", data.token);
      localStorage.setItem("userName", data.user.name);
      localStorage.setItem("userId", data.user.id);
      navigate("/dashboard");
    } catch (err) {
      const serverMessage = err?.response?.data?.message;
      const fallbackMessage = err?.response ? t.fallbackRegister : t.fallbackServer;
      setError(serverMessage || fallbackMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div dir={dir} className="flex min-h-[100dvh] items-center justify-center overflow-x-hidden bg-gradient-to-b from-violet-50 via-white to-slate-50 px-4 py-6">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-violet-100/60 md:p-8">
        <img
          src="/branding/logo.png"
          alt="StudyGenie logo"
          className="mx-auto mb-5 w-full max-w-xs object-contain"
        />
        <h1 className="mb-1 text-center text-3xl font-bold text-slate-900">{t.title}</h1>
        <p className="mb-6 text-center text-sm text-slate-600">{t.subtitle}</p>
        {error && <p className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <AuthForm type="register" onSubmit={handleRegister} loading={loading} />
        <p className="mt-5 text-center text-sm text-slate-600">
          {t.haveAccount}{" "}
          <Link className="font-medium text-violet-700" to="/login">
            {t.login}
          </Link>
        </p>
      </div>
    </div>
  );
}
