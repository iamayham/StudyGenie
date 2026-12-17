import { useState } from "react";
import { Link } from "react-router-dom";
import { resetPasswordWithOtp, sendForgotPasswordOtp } from "../api/auth";
import { useAppLanguage } from "../i18n/language";

export default function ForgotPasswordPage() {
  const { isArabic, dir } = useAppLanguage();
  const [email, setEmail] = useState("");
  const [step, setStep] = useState("requestOtp");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const t = isArabic
    ? {
        sendOtpFailed: "فشل إرسال رمز OTP. حاول مرة أخرى.",
        serverFailed: "تعذر الاتصال بالخادم. حاول مرة أخرى.",
        resetFailed: "فشل إعادة تعيين كلمة المرور. حاول مرة أخرى.",
        title: "هل نسيت كلمة المرور؟",
        subtitle: "أدخل بريدك الإلكتروني وسنرسل لك رمز OTP لمرة واحدة.",
        otpSentPrefix: "إذا كان هناك حساب مرتبط بـ",
        otpSentSuffix: "فقد تم إرسال رمز OTP.",
        otpPlaceholder: "أدخل رمز OTP المكوّن من 6 أرقام",
        passwordPlaceholder: "أدخل كلمة المرور الجديدة",
        resetting: "جارٍ إعادة التعيين...",
        verifyAndReset: "تحقق من OTP وأعد تعيين كلمة المرور",
        useDifferentEmail: "استخدم بريدًا إلكترونيًا آخر",
        emailPlaceholder: "أدخل بريدك الإلكتروني",
        sendingOtp: "جارٍ إرسال OTP...",
        sendOtp: "إرسال OTP",
        rememberPassword: "تتذكر كلمة المرور؟",
        backToLogin: "العودة لتسجيل الدخول",
      }
    : {
        sendOtpFailed: "Failed to send OTP. Please try again.",
        serverFailed: "Cannot reach server. Please try again.",
        resetFailed: "Failed to reset password. Please try again.",
        title: "Forgot password?",
        subtitle: "Enter your email and we will send a one-time OTP code.",
        otpSentPrefix: "If an account exists for",
        otpSentSuffix: "an OTP code has been sent.",
        otpPlaceholder: "Enter 6-digit OTP",
        passwordPlaceholder: "Enter new password",
        resetting: "Resetting...",
        verifyAndReset: "Verify OTP & Reset Password",
        useDifferentEmail: "Use different email",
        emailPlaceholder: "Enter your email",
        sendingOtp: "Sending OTP...",
        sendOtp: "Send OTP",
        rememberPassword: "Remember your password?",
        backToLogin: "Back to login",
      };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const data = await sendForgotPasswordOtp({ email });
      setMessage(data.message);
      setStep("verifyOtp");
    } catch (err) {
      const serverMessage = err?.response?.data?.message;
      const fallbackMessage = err?.response ? t.sendOtpFailed : t.serverFailed;
      setError(serverMessage || fallbackMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const data = await resetPasswordWithOtp({
        email,
        otp,
        newPassword,
      });
      setMessage(data.message);
      setStep("done");
    } catch (err) {
      setError(err?.response?.data?.message || t.resetFailed);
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
        <h1 className="mb-1 text-center text-2xl font-bold text-slate-900">{t.title}</h1>
        <p className="mb-6 text-center text-sm text-slate-600">{t.subtitle}</p>

        {step === "done" ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            {message}
          </div>
        ) : step === "verifyOtp" ? (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
              {t.otpSentPrefix} <span className="font-semibold">{email}</span>, {t.otpSentSuffix}
            </div>
            <input
              type="text"
              required
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              placeholder={t.otpPlaceholder}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3.5 text-base focus:border-violet-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-violet-100"
            />
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={t.passwordPlaceholder}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3.5 text-base focus:border-violet-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-violet-100"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-violet-600 p-3.5 text-base font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? t.resetting : t.verifyAndReset}
            </button>
            <button
              type="button"
              onClick={() => setStep("requestOtp")}
              className="w-full rounded-xl border border-slate-300 p-3.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              {t.useDifferentEmail}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.emailPlaceholder}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3.5 text-base focus:border-violet-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-violet-100"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-violet-600 p-3.5 text-base font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? t.sendingOtp : t.sendOtp}
            </button>
          </form>
        )}

        {error && <p className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        <p className="mt-5 text-center text-sm text-slate-600">
          {t.rememberPassword}{" "}
          <Link className="font-medium text-violet-700" to="/login">
            {t.backToLogin}
          </Link>
        </p>
      </div>
    </div>
  );
}
