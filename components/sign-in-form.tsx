"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthSeason } from "@/components/auth-season-shell";
import { authClient } from "@/lib/auth-client";

export function SignInForm() {
  const router = useRouter();
  const { setMood, setLookProgress, triggerCelebration, triggerShake } =
    useAuthSeason();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendInfo, setResendInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNeedsVerification(false);
    setResendInfo(null);
    setLoading(true);

    try {
      const { error: signInError } = await authClient.signIn.email({
        email: email.trim(),
        password,
        callbackURL: "/dashboard",
      });

      if (signInError) {
        triggerShake();
        if (
          signInError.code === "EMAIL_NOT_VERIFIED" ||
          signInError.status === 403
        ) {
          setNeedsVerification(true);
          setError(
            "Tu correo aún no está verificado. Te enviamos un enlace de verificación a tu bandeja de entrada.",
          );
          return;
        }
        setError(signInError.message ?? "Correo o contraseña incorrectos.");
        return;
      }

      triggerCelebration();
      await new Promise((r) => setTimeout(r, 550));
      router.push("/dashboard");
      router.refresh();
    } catch {
      triggerShake();
      setError("Ocurrió un error inesperado al conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResendVerification() {
    const cleanEmail = email.trim();
    if (!cleanEmail) return;
    setResending(true);
    setResendInfo(null);
    try {
      const { error: resendError } = await authClient.sendVerificationEmail({
        email: cleanEmail,
        callbackURL: "/dashboard",
      });
      if (resendError) {
        setResendInfo(
          resendError.message ?? "No se pudo reenviar el correo.",
        );
      } else {
        setResendInfo("Correo de verificación reenviado. Revisa tu bandeja.");
      }
    } finally {
      setResending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div
          role="alert"
          className={
            needsVerification
              ? "space-y-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200"
              : "rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
          }
        >
          <p>{error}</p>
          {needsVerification && (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={resending}
                onClick={handleResendVerification}
                className="cursor-pointer rounded-md border border-amber-300 bg-white px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-60 dark:border-amber-800 dark:bg-zinc-900 dark:text-amber-200"
              >
                {resending ? "Reenviando..." : "Reenviar correo"}
              </button>
              {resendInfo && <span className="text-xs">{resendInfo}</span>}
            </div>
          )}
        </div>
      )}

      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm font-medium">
          Correo electrónico
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onFocus={() => {
            setMood("watching");
            setLookProgress(Math.min(1, email.length / 28));
          }}
          onBlur={() => setMood("idle")}
          onChange={(e) => {
            const val = e.target.value;
            setEmail(val);
            setMood("watching");
            setLookProgress(Math.min(1, val.length / 28));
          }}
          placeholder="tu@correo.com"
          className="w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-100 dark:focus:ring-zinc-100/10"
        />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="password" className="block text-sm font-medium">
            Contraseña
          </label>
          <Link
            href="/forgot-password"
            className="text-xs font-medium text-zinc-600 underline underline-offset-4 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            ¿Olvidaste tu contraseña?
          </Link>
        </div>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onFocus={() => setMood("hiding")}
          onBlur={() => setMood("idle")}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className="w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-100 dark:focus:ring-zinc-100/10"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="btn-seasonal w-full cursor-pointer rounded-xl px-4 py-2.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Iniciando sesión..." : "Iniciar sesión"}
      </button>

      <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
        ¿Aún no tienes cuenta?{" "}
        <Link
          href="/sign-up"
          className="font-medium text-zinc-900 underline underline-offset-4 dark:text-zinc-100"
        >
          Regístrate aquí
        </Link>
      </p>
    </form>
  );
}
