"use client";
import { useState } from "react";
import Link from "next/link";
import { useLocale } from "@/lib/i18n/locale-context";

/** Same-site path to return to after signing in; anything else falls back to "/". */
function safeNextPath() {
  const next = new URLSearchParams(window.location.search).get("next");
  if (!next || !/^\/(?!\/)/.test(next)) return "/";
  const target = new URL(next, window.location.origin);
  return target.origin === window.location.origin ? `${target.pathname}${target.search}${target.hash}` : "/";
}

export default function SignInPage() {
  const { locale } = useLocale();
  const L = (es: string, en: string) => (locale === "en" ? en : es);
  const [emailOrUsername, setEmailOrUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!emailOrUsername.trim() || !password) {
      setError(L("Escribe tu correo o usuario y tu contraseña.", "Enter your email or username and your password."));
      return;
    }
    setLoading(true);
    setError(null);
    const res = await fetch("/api/auth/sign-in", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email_or_username: emailOrUsername, password }),
    });
    if (res.ok) {
      window.location.href = safeNextPath();
    } else {
      let data: any = {};
      try {
        data = await res.json();
      } catch {
        const txt = await res.text();
        data = { error: txt || L("No se pudo iniciar sesión", "Failed to sign in") };
      }
      setError(typeof data.error === "string" ? data.error : L("No se pudo iniciar sesión", "Failed to sign in"));
    }
    setLoading(false);
  }

  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-4 text-2xl font-semibold">{L("Iniciar sesión", "Sign in")}</h1>
      <form onSubmit={onSubmit} className="space-y-3">
        <input
          className="w-full rounded border px-3 py-2"
          placeholder={L("Correo o usuario", "Email or username")}
          value={emailOrUsername}
          onChange={(e) => setEmailOrUsername(e.target.value)}
        />
        <input
          className="w-full rounded border px-3 py-2"
          placeholder={L("Contraseña", "Password")}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <div className="text-sm text-red-600">{error}</div>}
        <button disabled={loading} className="w-full rounded-xl bg-brand px-3 py-2.5 font-semibold text-white hover:bg-brand-dark disabled:opacity-60">
          {loading ? L("Entrando...", "Signing in...") : L("Iniciar sesión", "Sign in")}
        </button>
      </form>
      <p className="mt-3 text-sm text-gray-600">
        {L("¿No tienes cuenta?", "Don’t have an account?")} <Link className="text-black underline" href="/sign-up">{L("Regístrate", "Sign up")}</Link>
      </p>
    </div>
  );
}


