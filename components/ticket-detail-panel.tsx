"use client";

import {
  useActionState,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  addTicketCommentAction,
  assignTicketAction,
  deleteTicketAction,
  updateTicketDetailsAction,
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
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  type TicketActivityItem,
  type TicketCategory,
  type TicketCommentItem,
  type TicketItem,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/ticket-types";

type TicketDetailPanelProps = {
  ticket: TicketItem;
  comments: TicketCommentItem[];
  activities: TicketActivityItem[];
  members: OrgMemberSummary[];
  currentUserId: string;
  memberRole: OrgRoleKey;
};

type TimelineFilter = "all" | "comments" | "audit";

type TimelineEntry =
  | { kind: "comment"; createdAt: string; item: TicketCommentItem }
  | { kind: "activity"; createdAt: string; item: TicketActivityItem };

function formatStatusLabel(value: string | null): string {
  if (!value) return "—";
  return STATUS_LABELS[value as TicketStatus] ?? value;
}

function formatPriorityLabel(value: string | null): string {
  if (!value) return "—";
  return PRIORITY_LABELS[value as TicketPriority] ?? value;
}

function describeActivity(
  activity: TicketActivityItem,
  fallbackCode: string,
): { badge: string; badgeClass: string; summary: React.ReactNode } {
  switch (activity.action) {
    case "created":
      return {
        badge: "Creación",
        badgeClass:
          "bg-violet-100 text-violet-800 dark:bg-violet-950/70 dark:text-violet-300",
        summary: (
          <>
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {activity.actorName}
            </span>{" "}
            registró el ticket{" "}
            <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
              {activity.toValue ?? fallbackCode}
            </span>{" "}
            en la mesa de soporte.
          </>
        ),
      };
    case "edited":
      return {
        badge: "Edición",
        badgeClass:
          "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300",
        summary: (
          <>
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {activity.actorName}
            </span>{" "}
            actualizó el requerimiento (
            <span className="font-medium text-slate-800 dark:text-slate-200">
              {activity.toValue ?? "detalles"}
            </span>
            ).
          </>
        ),
      };
    case "status_changed":
      return {
        badge: "Estado",
        badgeClass:
          "bg-teal-100 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300",
        summary: (
          <>
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {activity.actorName}
            </span>{" "}
            cambió el estado de{" "}
            <span className="font-medium text-slate-800 dark:text-slate-200">
              {formatStatusLabel(activity.fromValue)}
            </span>{" "}
            →{" "}
            <span className="font-semibold text-teal-700 dark:text-teal-300">
              {formatStatusLabel(activity.toValue)}
            </span>
            .
          </>
        ),
      };
    case "priority_changed":
      return {
        badge: "Prioridad",
        badgeClass:
          "bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300",
        summary: (
          <>
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {activity.actorName}
            </span>{" "}
            ajustó la prioridad de{" "}
            <span className="font-medium text-slate-800 dark:text-slate-200">
              {formatPriorityLabel(activity.fromValue)}
            </span>{" "}
            →{" "}
            <span className="font-semibold text-rose-700 dark:text-rose-300">
              {formatPriorityLabel(activity.toValue)}
            </span>
            .
          </>
        ),
      };
    case "assigned":
      return {
        badge: "Asignación",
        badgeClass:
          "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300",
        summary:
          !activity.fromValue && activity.toValue ? (
            <>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {activity.actorName}
              </span>{" "}
              asignó el caso a{" "}
              <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                {activity.toValue}
              </span>
              .
            </>
          ) : activity.fromValue && activity.toValue ? (
            <>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {activity.actorName}
              </span>{" "}
              reasignó el caso de{" "}
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {activity.fromValue}
              </span>{" "}
              →{" "}
              <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                {activity.toValue}
              </span>
              .
            </>
          ) : (
            <>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {activity.actorName}
              </span>{" "}
              dejó el caso sin asignar
              {activity.fromValue ? ` (antes: ${activity.fromValue})` : ""}.
            </>
          ),
      };
  }
}

export function TicketDetailPanel({
  ticket,
  comments,
  activities,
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
  const [timelineFilter, setTimelineFilter] = useState<TimelineFilter>("all");
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(ticket.title);
  const [editDescription, setEditDescription] = useState(
    ticket.description ?? "",
  );
  const [editCategory, setEditCategory] = useState<TicketCategory>(
    ticket.category,
  );
  const [editPriority, setEditPriority] = useState<TicketPriority>(
    ticket.priority,
  );
  const [editDueDate, setEditDueDate] = useState(ticket.dueDate ?? "");

  useEffect(() => {
    if (commentState?.success) {
      commentFormRef.current?.reset();
    }
  }, [commentState]);

  const timeline = useMemo<TimelineEntry[]>(() => {
    const entries: TimelineEntry[] = [
      ...activities.map((item) => ({
        kind: "activity" as const,
        createdAt: item.createdAt,
        item,
      })),
      ...comments.map((item) => ({
        kind: "comment" as const,
        createdAt: item.createdAt,
        item,
      })),
    ];

    return entries.sort((a, b) => {
      const diff =
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (diff !== 0) return diff;
      if (a.kind === "activity" && a.item.action === "created") return -1;
      if (b.kind === "activity" && b.item.action === "created") return 1;
      return 0;
    });
  }, [activities, comments]);

  const visibleEntries = useMemo(() => {
    if (timelineFilter === "comments") {
      return timeline.filter((entry) => entry.kind === "comment");
    }
    if (timelineFilter === "audit") {
      return timeline.filter((entry) => entry.kind === "activity");
    }
    return timeline;
  }, [timeline, timelineFilter]);

  const canEdit = hasTicketPermission(memberRole, "edit");
  const canAssign = hasTicketPermission(memberRole, "assign");
  const canUpdateStatus = hasTicketPermission(memberRole, "update_status");
  const canComment = hasTicketPermission(memberRole, "comment");
  const canInternalNote = hasTicketPermission(memberRole, "internal_note");
  const canDelete = hasTicketPermission(memberRole, "delete");
  const canClaim =
    memberRole === "technician" &&
    ticket.assignedToId === null &&
    ticket.status !== "triage";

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
        {editing && canEdit ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setError(null);
              startTransition(async () => {
                const res = await updateTicketDetailsAction(ticket.id, {
                  title: editTitle,
                  description: editDescription,
                  category: editCategory,
                  priority: editPriority,
                  dueDate: editDueDate,
                });
                if (res.error) {
                  setError(res.error);
                  return;
                }
                setEditing(false);
              });
            }}
            className="space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                Editar requerimiento (Triaje / Revisión)
              </p>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="cursor-pointer text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
              >
                Cancelar
              </button>
            </div>
            <input
              type="text"
              required
              maxLength={140}
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-violet-600 dark:border-slate-700 dark:bg-slate-900"
            />
            <textarea
              rows={3}
              maxLength={1500}
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              placeholder="Aclara el diagnóstico inicial, contexto o pasos para el técnico..."
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-violet-600 dark:border-slate-700 dark:bg-slate-900"
            />
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                Categoría:
                <select
                  value={editCategory}
                  onChange={(e) =>
                    setEditCategory(e.target.value as TicketCategory)
                  }
                  className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                >
                  {TICKET_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {CATEGORY_LABELS[c]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                Prioridad:
                <select
                  value={editPriority}
                  onChange={(e) =>
                    setEditPriority(e.target.value as TicketPriority)
                  }
                  className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                >
                  {TICKET_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {PRIORITY_LABELS[p]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                SLA / Límite:
                <input
                  type="date"
                  value={editDueDate}
                  onChange={(e) => setEditDueDate(e.target.value)}
                  className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
              </label>
              <button
                type="submit"
                disabled={isPending}
                className="btn-primary ml-auto cursor-pointer rounded-xl px-4 py-1.5 text-xs font-medium disabled:opacity-60"
              >
                {isPending ? "Guardando..." : "Guardar cambios"}
              </button>
            </div>
          </form>
        ) : (
          <div className="min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h1 className="min-w-0 flex-1 wrap-anywhere text-xl font-semibold text-slate-900 dark:text-slate-50">
                {ticket.title}
              </h1>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setEditTitle(ticket.title);
                    setEditDescription(ticket.description ?? "");
                    setEditCategory(ticket.category);
                    setEditPriority(ticket.priority);
                    setEditDueDate(ticket.dueDate ?? "");
                    setEditing(true);
                  }}
                  className="shrink-0 cursor-pointer rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Editar requerimiento
                </button>
              )}
            </div>
            {ticket.description && (
              <p className="mt-2 whitespace-pre-wrap wrap-anywhere text-sm leading-6 text-slate-600 dark:text-slate-300">
                {ticket.description}
              </p>
            )}
          </div>
        )}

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
                {TICKET_STATUSES.filter(
                  (s) => s !== "triage" || canEdit || ticket.status === "triage",
                ).map((s) => (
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

          {canEdit && ticket.status === "triage" && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => {
                setError(null);
                startTransition(async () => {
                  const res = await updateTicketStatusAction(ticket.id, "open");
                  if (res.error) setError(res.error);
                });
              }}
              className="cursor-pointer rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
            >
              Aprobar a cola técnica (Abierto)
            </button>
          )}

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

      {/* Línea de Tiempo Unificada (Auditoría + Bitácora) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Línea de tiempo y bitácora ({timeline.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Historial automático de auditoría combinado con las notas técnicas del equipo.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-stone-200/90 bg-white/70 p-1 text-xs dark:border-slate-800 dark:bg-slate-900/70">
            <button
              type="button"
              onClick={() => setTimelineFilter("all")}
              className={`cursor-pointer rounded-lg px-3 py-1 font-medium transition ${
                timelineFilter === "all"
                  ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
              }`}
            >
              Todo ({timeline.length})
            </button>
            <button
              type="button"
              onClick={() => setTimelineFilter("comments")}
              className={`cursor-pointer rounded-lg px-3 py-1 font-medium transition ${
                timelineFilter === "comments"
                  ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
              }`}
            >
              Notas ({comments.length})
            </button>
            <button
              type="button"
              onClick={() => setTimelineFilter("audit")}
              className={`cursor-pointer rounded-lg px-3 py-1 font-medium transition ${
                timelineFilter === "audit"
                  ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
              }`}
            >
              Auditoría ({activities.length})
            </button>
          </div>
        </div>

        {visibleEntries.length === 0 ? (
          <p className="rounded-xl border border-dashed border-stone-300 p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
            {timelineFilter === "comments"
              ? "Aún no hay comentarios ni notas técnicas en este caso."
              : timelineFilter === "audit"
                ? "No hay eventos de auditoría registrados para este ticket."
                : "Aún no hay actividad registrada en este caso."}
          </p>
        ) : (
          <ol className="relative space-y-3 border-l-2 border-violet-200/80 pl-4 dark:border-slate-800">
            {visibleEntries.map((entry) => {
              if (entry.kind === "activity") {
                const a = entry.item;
                const meta = describeActivity(a, ticket.code);
                return (
                  <li
                    key={`act-${a.id}`}
                    className="relative rounded-xl border border-stone-200/70 bg-stone-50/75 px-4 py-3 text-xs text-slate-600 dark:border-slate-800/90 dark:bg-slate-900/50 dark:text-slate-300"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -left-[22px] top-4 h-2.5 w-2.5 rounded-full border-2 border-white bg-violet-500 dark:border-slate-950 dark:bg-teal-400"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${meta.badgeClass}`}
                        >
                          {meta.badge}
                        </span>
                        <p className="leading-5">{meta.summary}</p>
                      </div>
                      <time className="text-[11px] text-slate-400">
                        {new Date(a.createdAt).toLocaleString("es-CO", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                      </time>
                    </div>
                  </li>
                );
              }

              const c = entry.item;
              return (
                <li
                  key={`com-${c.id}`}
                  className={`relative rounded-xl border p-4 ${
                    c.isInternal
                      ? "border-amber-200 bg-amber-50/80 dark:border-amber-900/50 dark:bg-amber-950/30"
                      : "border-stone-200/80 bg-white/85 dark:border-slate-800 dark:bg-slate-900/80"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[22px] top-5 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-slate-950 ${
                      c.isInternal ? "bg-amber-500" : "bg-slate-700 dark:bg-slate-300"
                    }`}
                  />
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {c.authorName}
                      </span>
                      {c.isInternal ? (
                        <span className="rounded-full bg-amber-200/70 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-900 dark:bg-amber-900/60 dark:text-amber-200">
                          Nota interna técnica
                        </span>
                      ) : (
                        <span className="rounded-full bg-stone-200/70 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          Comentario
                        </span>
                      )}
                    </div>
                    <time className="text-slate-400">
                      {new Date(c.createdAt).toLocaleString("es-CO", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </time>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-200">
                    {c.body}
                  </p>
                </li>
              );
            })}
          </ol>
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
              {canInternalNote ? (
                <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    name="isInternal"
                    className="h-4 w-4 rounded accent-violet-600"
                  />
                  Marcar como nota interna (oculta para Auditor / Cliente)
                </label>
              ) : (
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Tu mensaje será visible para el equipo de soporte asignado al caso.
                </span>
              )}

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
