"use client";

import { useState, useTransition } from "react";
import {
  revokeOtherSessionsAction,
  revokeSessionByIdAction,
} from "@/app/actions/sessions";

export type ActiveSessionItem = {
  id: string;
  isCurrent: boolean;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  expiresAt: string;
};

function describeUserAgent(ua: string | null): {
  title: string;
  kind: "mobile" | "desktop" | "bot";
} {
  if (!ua || !ua.trim()) {
    return { title: "Navegador o cliente sin identificar", kind: "desktop" };
  }

  const lower = ua.toLowerCase();
  if (
    lower.includes("node") ||
    lower.includes("curl") ||
    lower.includes("postman") ||
    lower.includes("python")
  ) {
    return { title: `Cliente automatizado (${ua.slice(0, 36)})`, kind: "bot" };
  }

  let browser = "Navegador web";
  if (ua.includes("Edg/")) browser = "Microsoft Edge";
  else if (ua.includes("OPR/") || ua.includes("Opera")) browser = "Opera";
  else if (ua.includes("Firefox/")) browser = "Mozilla Firefox";
  else if (ua.includes("Chrome/") && !ua.includes("Edg/"))
    browser = "Google Chrome";
  else if (ua.includes("Safari/") && !ua.includes("Chrome/"))
    browser = "Apple Safari";

  let os = "Dispositivo";
  let kind: "mobile" | "desktop" = "desktop";
  if (ua.includes("iPhone")) {
    os = "iPhone (iOS)";
    kind = "mobile";
  } else if (ua.includes("iPad")) {
    os = "iPad (iPadOS)";
    kind = "mobile";
  } else if (ua.includes("Android")) {
    os = "Android";
    kind = "mobile";
  } else if (ua.includes("Windows")) {
    os = "Windows";
  } else if (ua.includes("Mac OS X") || ua.includes("Macintosh")) {
    os = "macOS";
  } else if (ua.includes("Linux")) {
    os = "Linux";
  }

  return { title: `${browser} en ${os}`, kind };
}

export function ActiveSessionsCard({
  sessions,
}: {
  sessions: ActiveSessionItem[];
}) {
  const [isPending, startTransition] = useTransition();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);

  const otherSessionsCount = sessions.filter((s) => !s.isCurrent).length;

  return (
    <section className="surface-subtle mt-6 space-y-4 rounded-xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Sesiones y dispositivos activos ({sessions.length})
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Consulta dónde está abierta tu cuenta en la tabla{" "}
            <code className="font-mono">session</code> y revoca accesos remotos
            al instante sin exponer tokens en el navegador.
          </p>
        </div>

        {otherSessionsCount > 0 && (
          <button
            type="button"
            disabled={isPending}
            onClick={() => {
              setFeedback(null);
              setPendingId("__all__");
              startTransition(async () => {
                const res = await revokeOtherSessionsAction();
                setPendingId(null);
                if (res.error) {
                  setFeedback({ type: "error", message: res.error });
                  return;
                }
                setFeedback({
                  type: "success",
                  message:
                    "Se cerraron todas las demás sesiones activas en PostgreSQL.",
                });
              });
            }}
            className="cursor-pointer rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
          >
            {isPending && pendingId === "__all__"
              ? "Cerrando sesiones..."
              : `Cerrar las demás sesiones (${otherSessionsCount})`}
          </button>
        )}
      </div>

      {feedback && (
        <div
          role="status"
          className={
            feedback.type === "error"
              ? "rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
              : "rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
          }
        >
          {feedback.message}
        </div>
      )}

      <ul className="space-y-2.5">
        {sessions.map((s) => {
          const device = describeUserAgent(s.userAgent);
          const isRevokingThis = isPending && pendingId === s.id;

          return (
            <li
              key={s.id}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 transition ${
                s.isCurrent
                  ? "border-teal-300/80 bg-white/90 dark:border-teal-800/70 dark:bg-slate-900/90"
                  : "border-stone-200/80 bg-white/70 dark:border-slate-800 dark:bg-slate-900/60"
              }`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {device.title}
                  </span>
                  {s.isCurrent ? (
                    <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 dark:bg-teal-950/80 dark:text-teal-300">
                      Sesión actual
                    </span>
                  ) : (
                    <span className="rounded-full bg-stone-200/80 px-2 py-0.5 text-[10px] font-medium uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                      Remota
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  IP:{" "}
                  <code className="font-mono text-slate-700 dark:text-slate-300">
                    {s.ipAddress || "No registrada"}
                  </code>{" "}
                  · Iniciada:{" "}
                  {new Date(s.createdAt).toLocaleString("es-CO", {
                    dateStyle: "short",
                    timeStyle: "short",
                  })}{" "}
                  · Expira:{" "}
                  {new Date(s.expiresAt).toLocaleDateString("es-CO", {
                    dateStyle: "short",
                  })}
                </p>
              </div>

              {!s.isCurrent && (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => {
                    setFeedback(null);
                    setPendingId(s.id);
                    startTransition(async () => {
                      const res = await revokeSessionByIdAction(s.id);
                      setPendingId(null);
                      if (res.error) {
                        setFeedback({ type: "error", message: res.error });
                        return;
                      }
                      setFeedback({
                        type: "success",
                        message: "Sesión remota cerrada correctamente.",
                      });
                    });
                  }}
                  className="cursor-pointer rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-red-900 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                >
                  {isRevokingThis ? "Cerrando..." : "Cerrar sesión"}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
