"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

type ProfileFormsProps = {
  initialName: string;
  email: string;
};

export function ProfileForms({ initialName, email }: ProfileFormsProps) {
  const router = useRouter();

  const [name, setName] = useState(initialName);
  const [nameStatus, setNameStatus] = useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);
  const [savingName, setSavingName] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  async function handleNameSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNameStatus(null);
    const trimmed = name.trim();
    if (!trimmed) {
      setNameStatus({ type: "error", message: "El nombre no puede estar vacío." });
      return;
    }

    setSavingName(true);
    try {
      const { error } = await authClient.updateUser({ name: trimmed });
      if (error) {
        setNameStatus({
          type: "error",
          message: error.message ?? "No se pudo actualizar el nombre.",
        });
        return;
      }
      setNameStatus({
        type: "success",
        message: "Nombre actualizado en PostgreSQL y en tu sesión.",
      });
      router.refresh();
    } catch {
      setNameStatus({
        type: "error",
        message: "Error inesperado al actualizar el perfil.",
      });
    } finally {
      setSavingName(false);
    }
  }

  async function handlePasswordSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPasswordStatus(null);

    if (newPassword.length < 8) {
      setPasswordStatus({
        type: "error",
        message: "La nueva contraseña debe tener al menos 8 caracteres.",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus({
        type: "error",
        message: "Las contraseñas nuevas no coinciden.",
      });
      return;
    }

    setSavingPassword(true);
    try {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: true,
      });

      if (error) {
        setPasswordStatus({
          type: "error",
          message: error.message ?? "No se pudo cambiar la contraseña.",
        });
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordStatus({
        type: "success",
        message: "Contraseña actualizada y demás sesiones cerradas.",
      });
    } catch {
      setPasswordStatus({
        type: "error",
        message: "Error inesperado al cambiar la contraseña.",
      });
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form
        onSubmit={handleNameSubmit}
        className="space-y-4 rounded-xl border border-zinc-200 bg-zinc-50 p-5 dark:border-zinc-800 dark:bg-zinc-950"
      >
        <div>
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Datos del perfil
          </h2>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Actualiza la tabla <code className="font-mono">user</code> vía{" "}
            <code className="font-mono">authClient.updateUser</code>.
          </p>
        </div>

        {nameStatus && (
          <div
            role="status"
            className={
              nameStatus.type === "error"
                ? "rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
                : "rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
            }
          >
            {nameStatus.message}
          </div>
        )}

        <div>
          <label htmlFor="profile-email" className="mb-1 block text-xs font-medium">
            Correo electrónico
          </label>
          <input
            id="profile-email"
            type="email"
            value={email}
            disabled
            className="w-full cursor-not-allowed rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400"
          />
        </div>

        <div>
          <label htmlFor="profile-name" className="mb-1 block text-xs font-medium">
            Nombre completo
          </label>
          <input
            id="profile-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-100"
          />
        </div>

        <button
          type="submit"
          disabled={savingName}
          className="cursor-pointer rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {savingName ? "Guardando..." : "Guardar nombre"}
        </button>
      </form>

      <form
        onSubmit={handlePasswordSubmit}
        className="space-y-4 rounded-xl border border-zinc-200 bg-zinc-50 p-5 dark:border-zinc-800 dark:bg-zinc-950"
      >
        <div>
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Cambiar contraseña
          </h2>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Verifica la clave actual y genera un nuevo hash en{" "}
            <code className="font-mono">account</code>.
          </p>
        </div>

        {passwordStatus && (
          <div
            role="status"
            className={
              passwordStatus.type === "error"
                ? "rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
                : "rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
            }
          >
            {passwordStatus.message}
          </div>
        )}

        <div>
          <label htmlFor="current-password" className="mb-1 block text-xs font-medium">
            Contraseña actual
          </label>
          <input
            id="current-password"
            type="password"
            required
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-100"
          />
        </div>

        <div>
          <label htmlFor="new-password" className="mb-1 block text-xs font-medium">
            Nueva contraseña
          </label>
          <input
            id="new-password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Mínimo 8 caracteres"
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-100"
          />
        </div>

        <div>
          <label htmlFor="confirm-password" className="mb-1 block text-xs font-medium">
            Confirmar nueva contraseña
          </label>
          <input
            id="confirm-password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-100"
          />
        </div>

        <button
          type="submit"
          disabled={savingPassword}
          className="cursor-pointer rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {savingPassword ? "Actualizando..." : "Actualizar contraseña"}
        </button>
      </form>
    </div>
  );
}
