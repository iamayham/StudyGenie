import { useState } from "react";
import { useAppLanguage } from "../i18n/language";

export default function AuthForm({ type, onSubmit, loading }) {
  const isRegister = type === "register";
  const { isArabic } = useAppLanguage();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(form);
  };
  const t = isArabic
    ? {
        fullName: "الاسم الكامل",
        email: "البريد الإلكتروني",
        password: "كلمة المرور",
        wait: "يرجى الانتظار...",
        create: "إنشاء حساب",
        login: "تسجيل الدخول",
      }
    : {
        fullName: "Full name",
        email: "Email",
        password: "Password",
        wait: "Please wait...",
        create: "Create account",
        login: "Log in",
      };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {isRegister && (
        <input
          className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3.5 text-base focus:border-violet-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-violet-100"
          type="text"
          name="name"
          placeholder={t.fullName}
          value={form.name}
          onChange={handleChange}
          required
        />
      )}
      <input
        className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3.5 text-base focus:border-violet-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-violet-100"
        type="email"
        name="email"
        placeholder={t.email}
        value={form.email}
        onChange={handleChange}
        required
      />
      <input
        className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3.5 text-base focus:border-violet-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-violet-100"
        type="password"
        name="password"
        placeholder={t.password}
        value={form.password}
        onChange={handleChange}
        required
        minLength={6}
      />
      <button
        className="w-full rounded-xl bg-violet-600 p-3.5 text-base font-semibold text-white shadow-sm shadow-violet-200 transition hover:bg-violet-700 focus:outline-none focus:ring-4 focus:ring-violet-100 disabled:opacity-50"
        type="submit"
        disabled={loading}
      >
        {loading ? t.wait : isRegister ? t.create : t.login}
      </button>
    </form>
  );
}
