"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuthSeason } from "@/components/auth-season-shell";
import { authClient } from "@/lib/auth-client";

export function ForgotPasswordForm() {
  const { setMood, setLookProgress, triggerCelebration, triggerShake } =
    useAuthSeason();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const { error: resetError } = await authClient.requestPasswordReset({
        email: email.trim(),
        redirectTo: "/reset-password",
      });

      if (resetError) {
        triggerShake();
        setError(
          resetError.message ?? "No se pudo procesar la solicitud.",
        );
        return;
      }

      triggerCelebration();
      setSent(true);
    } catch {
      triggerShake();
      setError("Ocurrió un error inesperado al conectar con el servidor.");
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
          <p className="font-semibold">Solicitud enviada</p>
          <p className="mt-1 text-xs leading-5">
            Si existe una cuenta registrada con{" "}
            <span className="font-semibold">{email.trim()}</span>, recibirás un
            correo con el enlace para crear una nueva contraseña.
          </p>
        </div>

        <Link
          href="/sign-in"
          className="block w-full rounded-lg bg-zinc-900 px-4 py-2.5 text-center text-sm font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          Volver a iniciar sesión
        </Link>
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
        <label htmlFor="forgot-email" className="mb-1.5 block text-sm font-medium">
          Correo electrónico
        </label>
        <input
          id="forgot-email"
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

      <button
        type="submit"
        disabled={loading}
        className="btn-seasonal w-full cursor-pointer rounded-xl px-4 py-2.5 text-sm font-medium disabled:opacity-60"
      >
        {loading ? "Enviando enlace..." : "Enviar enlace de recuperación"}
      </button>

      <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
        <Link
          href="/sign-in"
          className="font-medium text-zinc-900 underline underline-offset-4 dark:text-zinc-100"
        >
          Volver a iniciar sesión
        </Link>
      </p>
    </form>
  );
}
