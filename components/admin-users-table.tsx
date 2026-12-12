"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  role: string;
  banned: boolean;
  emailVerified: boolean;
  createdAt: string;
};

type AdminUsersTableProps = {
  users: AdminUserRow[];
  currentUserId: string;
};

export function AdminUsersTable({ users, currentUserId }: AdminUsersTableProps) {
  const router = useRouter();
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function runAdminAction(
    userId: string,
    action: () => Promise<{ error?: { message?: string } | null }>,
    fallbackMessage: string,
  ) {
    setError(null);
    setBusyUserId(userId);
    try {
      const { error: actionError } = await action();
      if (actionError) {
        setError(actionError.message ?? fallbackMessage);
        return;
      }
      setConfirmDeleteId(null);
      router.refresh();
    } catch {
      setError("Error inesperado al comunicarse con el servidor.");
    } finally {
      setBusyUserId(null);
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-50 text-xs uppercase text-zinc-500 dark:bg-zinc-950 dark:text-zinc-400">
            <tr>
              <th className="px-4 py-3 font-medium">Usuario</th>
              <th className="px-4 py-3 font-medium">Correo</th>
              <th className="px-4 py-3 font-medium">Estado</th>
              <th className="px-4 py-3 font-medium">Rol</th>
              <th className="px-4 py-3 text-right font-medium">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {users.map((u) => {
              const isSelf = u.id === currentUserId;
              const isAdmin = u.role === "admin";
              const targetRole = isAdmin ? "user" : "admin";
              const isBusy = busyUserId === u.id;
              const isConfirmingDelete = confirmDeleteId === u.id;

              return (
                <tr key={u.id} className="bg-white dark:bg-zinc-900">
                  <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">
                    {u.name}
                    {isSelf && (
                      <span className="ml-2 text-xs text-zinc-400">(tú)</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                    <div>{u.email}</div>
                    <span className="text-[11px] text-zinc-400">
                      {u.emailVerified ? "Verificado" : "Sin verificar"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        u.banned
                          ? "inline-flex rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800 dark:bg-red-950/60 dark:text-red-300"
                          : "inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                      }
                    >
                      {u.banned ? "Suspendido" : "Activo"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        isAdmin
                          ? "inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                          : "inline-flex rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                      }
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {isConfirmingDelete ? (
                      <div className="inline-flex items-center gap-2">
                        <span className="text-xs text-red-600 dark:text-red-400">
                          ¿Eliminar?
                        </span>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            runAdminAction(
                              u.id,
                              () => authClient.admin.removeUser({ userId: u.id }),
                              "No se pudo eliminar la cuenta.",
                            )
                          }
                          className="cursor-pointer rounded-lg bg-red-600 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-red-700 disabled:opacity-50"
                        >
                          {isBusy ? "Eliminando..." : "Confirmar"}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(null)}
                          className="cursor-pointer rounded-lg border border-zinc-300 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:text-zinc-300"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          disabled={isSelf || isBusy}
                          onClick={() =>
                            runAdminAction(
                              u.id,
                              () =>
                                authClient.admin.setRole({
                                  userId: u.id,
                                  role: targetRole,
                                }),
                              "No se pudo cambiar el rol.",
                            )
                          }
                          className="cursor-pointer rounded-lg border border-zinc-300 px-2.5 py-1 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                        >
                          {isAdmin ? "Pasar a user" : "Hacer admin"}
                        </button>

                        <button
                          type="button"
                          disabled={isSelf || isBusy}
                          onClick={() =>
                            runAdminAction(
                              u.id,
                              () =>
                                u.banned
                                  ? authClient.admin.unbanUser({ userId: u.id })
                                  : authClient.admin.banUser({
                                      userId: u.id,
                                      banReason:
                                        "Suspendido por un administrador",
                                    }),
                              "No se pudo actualizar el estado del usuario.",
                            )
                          }
                          className="cursor-pointer rounded-lg border border-amber-300 px-2.5 py-1 text-xs font-medium text-amber-800 transition hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-amber-800 dark:text-amber-300 dark:hover:bg-amber-950/40"
                        >
                          {u.banned ? "Reactivar" : "Suspender"}
                        </button>

                        <button
                          type="button"
                          disabled={isSelf || isBusy}
                          onClick={() => setConfirmDeleteId(u.id)}
                          className="cursor-pointer rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                        >
                          Eliminar
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
