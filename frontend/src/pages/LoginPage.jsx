import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthForm from "../components/AuthForm";
import { loginUser } from "../api/auth";
import { useAppLanguage } from "../i18n/language";

export default function LoginPage() {
  const navigate = useNavigate();
  const { isArabic, dir } = useAppLanguage();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const t = isArabic
    ? {
        fallbackLogin: "فشل تسجيل الدخول. حاول مرة أخرى.",
        fallbackServer: "تعذر الاتصال بالخادم. حاول مرة أخرى.",
        title: "مرحبًا بعودتك",
        subtitle: "سجّل الدخول للمتابعة باستخدام StudyGenie.",
        forgot: "نسيت كلمة المرور؟",
        newHere: "جديد هنا؟",
        createAccount: "أنشئ حسابًا",
      }
    : {
        fallbackLogin: "Login failed. Please try again.",
        fallbackServer: "Cannot reach server. Please try again.",
        title: "Welcome back",
        subtitle: "Log in to continue using StudyGenie.",
        forgot: "Forgot password?",
        newHere: "New here?",
        createAccount: "Create an account",
      };

  const handleLogin = async ({ email, password }) => {
    setError("");
    setLoading(true);
    try {
      const data = await loginUser({ email, password });
      localStorage.setItem("user", JSON.stringify(data.user));
      localStorage.setItem("token", data.token);
      localStorage.setItem("userName", data.user.name);
      localStorage.setItem("userId", data.user.id);
      navigate("/dashboard");
    } catch (err) {
      const serverMessage = err?.response?.data?.message;
      const fallbackMessage = err?.response ? t.fallbackLogin : t.fallbackServer;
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
        <AuthForm type="login" onSubmit={handleLogin} loading={loading} />
        <p className="mt-3 text-end text-sm">
          <Link className="font-medium text-violet-700 hover:text-violet-800" to="/forgot-password">
            {t.forgot}
          </Link>
        </p>
        <p className="mt-5 text-center text-sm text-slate-600">
          {t.newHere}{" "}
          <Link className="font-medium text-violet-700" to="/register">
            {t.createAccount}
          </Link>
        </p>
      </div>
    </div>
  );
}
