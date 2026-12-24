"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthSeason } from "@/components/auth-season-shell";
import { authClient } from "@/lib/auth-client";

export function SignUpForm() {
  const router = useRouter();
  const { setMood, setLookProgress, triggerCelebration, triggerShake } =
    useAuthSeason();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [verificationSentTo, setVerificationSentTo] = useState<string | null>(
    null,
  );
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const cleanEmail = email.trim();

    try {
      const { data, error: signUpError } = await authClient.signUp.email({
        name: name.trim(),
        email: cleanEmail,
        password,
        callbackURL: "/dashboard",
      });

      if (signUpError) {
        triggerShake();
        setError(signUpError.message ?? "No se pudo completar el registro.");
        return;
      }

      triggerCelebration();

      if (data?.token) {
        await new Promise((r) => setTimeout(r, 550));
        router.push("/dashboard");
        router.refresh();
        return;
      }

      setVerificationSentTo(cleanEmail);
    } catch {
      triggerShake();
      setError("Ocurrió un error inesperado al conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (!verificationSentTo) return;
    setResending(true);
    setResendMessage(null);
    try {
      const { error: resendError } = await authClient.sendVerificationEmail({
        email: verificationSentTo,
        callbackURL: "/dashboard",
      });
      if (resendError) {
        setResendMessage(
          resendError.message ?? "No se pudo reenviar el correo.",
        );
      } else {
        setResendMessage("Enviamos un nuevo correo de verificación.");
      }
    } finally {
      setResending(false);
    }
  }

  if (verificationSentTo) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
          <p className="font-semibold">¡Cuenta creada! Revisa tu correo</p>
          <p className="mt-1 text-xs leading-5">
            Enviamos un enlace de verificación a{" "}
            <span className="font-semibold">{verificationSentTo}</span>. Haz
            clic en ese enlace para activar tu cuenta y entrar automáticamente.
          </p>
        </div>

        {resendMessage && (
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            {resendMessage}
          </p>
        )}

        <div className="flex flex-col gap-2">
          <button
            type="button"
            disabled={resending}
            onClick={handleResend}
            className="w-full cursor-pointer rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-900 transition hover:bg-zinc-100 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
          >
            {resending ? "Reenviando..." : "Reenviar correo de verificación"}
          </button>
          <Link
            href="/sign-in"
            className="block w-full rounded-lg bg-zinc-900 px-4 py-2 text-center text-sm font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Ir a iniciar sesión
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </div>
      )}

      <div>
        <label htmlFor="name" className="mb-1.5 block text-sm font-medium">
          Nombre completo
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          autoComplete="name"
          value={name}
          onFocus={() => {
            setMood("watching");
            setLookProgress(Math.min(1, name.length / 22));
          }}
          onBlur={() => setMood("idle")}
          onChange={(e) => {
            const val = e.target.value;
            setName(val);
            setMood("watching");
            setLookProgress(Math.min(1, val.length / 22));
          }}
          placeholder="Leonardo Ardila"
          className="w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-100 dark:focus:ring-zinc-100/10"
        />
      </div>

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
        <label htmlFor="password" className="mb-1.5 block text-sm font-medium">
          Contraseña
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={password}
          onFocus={() => setMood("hiding")}
          onBlur={() => setMood("idle")}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Mínimo 8 caracteres"
          className="w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-100 dark:focus:ring-zinc-100/10"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="btn-seasonal w-full cursor-pointer rounded-xl px-4 py-2.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Creando cuenta..." : "Crear cuenta"}
      </button>

      <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
        ¿Ya tienes una cuenta?{" "}
        <Link
          href="/sign-in"
          className="font-medium text-zinc-900 underline underline-offset-4 dark:text-zinc-100"
        >
          Inicia sesión
        </Link>
      </p>
    </form>
  );
}
