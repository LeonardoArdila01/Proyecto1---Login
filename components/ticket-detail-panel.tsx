"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  addTicketCommentAction,
  assignTicketAction,
  deleteTicketAction,
  updateTicketPriorityAction,
  updateTicketStatusAction,
  type TicketActionState,
} from "@/app/actions/tickets";
import {
  hasTicketPermission,
  ORG_ROLE_META,
  type OrgRoleKey,
} from "@/lib/permissions";
import type { OrgMemberSummary } from "@/lib/session";
import {
  CATEGORY_LABELS,
  PRIORITY_LABELS,
  STATUS_LABELS,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  type TicketCommentItem,
  type TicketItem,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/ticket-types";

type TicketDetailPanelProps = {
  ticket: TicketItem;
  comments: TicketCommentItem[];
  members: OrgMemberSummary[];
  currentUserId: string;
  memberRole: OrgRoleKey;
};

export function TicketDetailPanel({
  ticket,
  comments,
  members,
  currentUserId,
  memberRole,
}: TicketDetailPanelProps) {
  const router = useRouter();
  const commentFormRef = useRef<HTMLFormElement>(null);
  const [commentState, commentAction, isCommenting] = useActionState<
    TicketActionState,
    FormData
  >(addTicketCommentAction, null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (commentState?.success) {
      commentFormRef.current?.reset();
    }
  }, [commentState]);

  const canAssign = hasTicketPermission(memberRole, "assign");
  const canUpdateStatus = hasTicketPermission(memberRole, "update_status");
  const canComment = hasTicketPermission(memberRole, "comment");
  const canDelete = hasTicketPermission(memberRole, "delete");
  const canClaim = memberRole === "technician" && ticket.assignedToId === null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="text-xs font-medium uppercase tracking-wider text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
        >
          ← Volver a Mesa de Tickets
        </Link>
        <span className="rounded-md bg-slate-900 px-2.5 py-1 font-mono text-xs font-semibold text-white dark:bg-slate-100 dark:text-slate-900">
          {ticket.code}
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </div>
      )}

      <div className="surface-subtle space-y-4 rounded-xl p-5">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-50">
            {ticket.title}
          </h1>
          {ticket.description && (
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600 dark:text-slate-300">
              {ticket.description}
            </p>
          )}
        </div>

        <div className="grid gap-3 border-t border-stone-200/80 pt-4 text-xs sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800">
          <div>
            <p className="text-slate-500">Categoría</p>
            <p className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
              {CATEGORY_LABELS[ticket.category]}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Creado por</p>
            <p className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
              {ticket.createdByName}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Solicitante / Área</p>
            <p className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
              {ticket.requesterName ?? "No especificado"}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Fecha límite (SLA)</p>
            <p className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
              {ticket.dueDate ?? "Sin fecha"}
            </p>
          </div>
        </div>

        {/* Controles por rol */}
        <div className="flex flex-wrap items-center gap-3 border-t border-stone-200/80 pt-4 dark:border-slate-800">
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            Estado:
            {canUpdateStatus ? (
              <select
                value={ticket.status}
                disabled={isPending}
                onChange={(e) => {
                  setError(null);
                  startTransition(async () => {
                    const res = await updateTicketStatusAction(
                      ticket.id,
                      e.target.value as TicketStatus,
                    );
                    if (res.error) setError(res.error);
                  });
                }}
                className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {TICKET_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            ) : (
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {STATUS_LABELS[ticket.status]}
              </span>
            )}
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            Prioridad:
            {canAssign ? (
              <select
                value={ticket.priority}
                disabled={isPending}
                onChange={(e) => {
                  setError(null);
                  startTransition(async () => {
                    const res = await updateTicketPriorityAction(
                      ticket.id,
                      e.target.value as TicketPriority,
                    );
                    if (res.error) setError(res.error);
                  });
                }}
                className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {TICKET_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_LABELS[p]}
                  </option>
                ))}
              </select>
            ) : (
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {PRIORITY_LABELS[ticket.priority]}
              </span>
            )}
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            Responsable:
            {canAssign ? (
              <select
                value={ticket.assignedToId ?? ""}
                disabled={isPending}
                onChange={(e) => {
                  setError(null);
                  startTransition(async () => {
                    const res = await assignTicketAction(
                      ticket.id,
                      e.target.value || null,
                    );
                    if (res.error) setError(res.error);
                  });
                }}
                className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="">Sin asignar</option>
                {members.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.name} ({ORG_ROLE_META[m.role]?.label ?? m.role})
                  </option>
                ))}
              </select>
            ) : (
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {ticket.assignedToName ?? "Sin asignar"}
              </span>
            )}
          </label>

          {canClaim && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => {
                setError(null);
                startTransition(async () => {
                  const res = await assignTicketAction(
                    ticket.id,
                    currentUserId,
                  );
                  if (res.error) setError(res.error);
                });
              }}
              className="cursor-pointer rounded-lg border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-800 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-300"
            >
              Asignarme este ticket
            </button>
          )}

          {canDelete && (
            <div className="ml-auto">
              {confirmDelete ? (
                <div className="inline-flex items-center gap-2">
                  <span className="text-xs text-red-600">¿Borrar?</span>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => {
                      startTransition(async () => {
                        const res = await deleteTicketAction(ticket.id);
                        if (res.error) {
                          setError(res.error);
                          return;
                        }
                        router.push("/dashboard");
                        router.refresh();
                      });
                    }}
                    className="cursor-pointer rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="cursor-pointer rounded-lg border border-stone-300 px-3 py-1.5 text-xs dark:border-slate-700"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="cursor-pointer rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400"
                >
                  Eliminar ticket
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bitácora de comentarios */}
      <div className="space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Bitácora de seguimiento ({comments.length})
        </h2>

        {comments.length === 0 ? (
          <p className="rounded-xl border border-dashed border-stone-300 p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
            Aún no hay comentarios ni notas técnicas en este caso.
          </p>
        ) : (
          <ul className="space-y-3">
            {comments.map((c) => (
              <li
                key={c.id}
                className={
                  c.isInternal
                    ? "rounded-xl border border-amber-200 bg-amber-50/80 p-4 dark:border-amber-900/50 dark:bg-amber-950/30"
                    : "rounded-xl border border-stone-200/80 bg-white/80 p-4 dark:border-slate-800 dark:bg-slate-900/70"
                }
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {c.authorName}
                    </span>
                    {c.isInternal && (
                      <span className="rounded-full bg-amber-200/70 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-900 dark:bg-amber-900/60 dark:text-amber-200">
                        Nota interna técnica
                      </span>
                    )}
                  </div>
                  <span className="text-slate-400">
                    {new Date(c.createdAt).toLocaleString("es-CO", {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-200">
                  {c.body}
                </p>
              </li>
            ))}
          </ul>
        )}

        {canComment && (
          <form
            ref={commentFormRef}
            action={commentAction}
            className="surface-subtle space-y-3 rounded-xl p-4"
          >
            <input type="hidden" name="ticketId" value={ticket.id} />

            {commentState?.error && (
              <p className="text-xs text-red-600 dark:text-red-400">
                {commentState.error}
              </p>
            )}

            <textarea
              name="body"
              required
              rows={3}
              maxLength={2000}
              placeholder="Escribe diagnóstico, avance o solución aplicada..."
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-violet-600 dark:border-slate-700 dark:bg-slate-900"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  name="isInternal"
                  className="h-4 w-4 rounded accent-violet-600"
                />
                Marcar como nota interna (oculta para Supervisores / Lectura)
              </label>

              <button
                type="submit"
                disabled={isCommenting}
                className="btn-primary cursor-pointer rounded-xl px-4 py-2 text-sm font-medium transition disabled:opacity-60"
              >
                {isCommenting ? "Guardando..." : "Agregar nota"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
