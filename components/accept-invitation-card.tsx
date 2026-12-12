"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

type AcceptInvitationCardProps = {
  invitationId: string;
  isAuthenticated: boolean;
  userEmail: string | null;
};

export function AcceptInvitationCard({
  invitationId,
  isAuthenticated,
  userEmail,
}: AcceptInvitationCardProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isAuthenticated) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Para aceptar esta invitación debes iniciar sesión o registrarte con el
          correo al que te invitaron.
        </p>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <Link
            href="/sign-in"
            className="btn-primary flex-1 rounded-xl px-4 py-2.5 text-center text-sm font-medium transition"
          >
            Iniciar sesión
          </Link>
          <Link
            href="/sign-up"
            className="flex-1 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-center text-sm font-medium text-slate-900 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            Crear cuenta
          </Link>
        </div>
      </div>
    );
  }

  async function handleAccept() {
    setError(null);
    setLoading(true);
    try {
      const { data, error: acceptError } =
        await authClient.organization.acceptInvitation({
          invitationId,
        });

      if (acceptError) {
        setError(
          acceptError.message ??
            "No se pudo aceptar la invitación. Verifica que iniciaste sesión con el correo invitado.",
        );
        return;
      }

      if (data?.invitation?.organizationId) {
        await authClient.organization.setActive({
          organizationId: data.invitation.organizationId,
        });
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Ocurrió un error inesperado al aceptar la invitación.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Sesión actual:{" "}
        <span className="font-semibold text-slate-900 dark:text-slate-100">
          {userEmail}
        </span>
      </p>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </div>
      )}

      <button
        type="button"
        disabled={loading}
        onClick={handleAccept}
        className="btn-primary w-full cursor-pointer rounded-xl px-4 py-2.5 text-sm font-medium transition disabled:opacity-60"
      >
        {loading ? "Uniéndote al equipo..." : "Aceptar invitación y entrar"}
      </button>
    </div>
  );
}
