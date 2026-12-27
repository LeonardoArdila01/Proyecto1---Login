"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  assignTicketAction,
  createTicketAction,
  deleteTicketAction,
  updateTicketStatusAction,
  type TicketActionState,
} from "@/app/actions/tickets";
import {
  getTicketVisibilityMode,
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
  type TicketCategory,
  type TicketFilters,
  type TicketItem,
  type TicketPriority,
  type TicketScope,
  type TicketStats,
  type TicketStatus,
} from "@/lib/ticket-types";

type TicketsBoardProps = {
  tickets: TicketItem[];
  stats: TicketStats;
  filters: Required<TicketFilters>;
  members: OrgMemberSummary[];
  currentUserId: string;
  memberRole: OrgRoleKey;
};

const PRIORITY_BADGE: Record<TicketPriority, string> = {
  urgent:
    "bg-rose-100 text-rose-800 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60",
  high: "bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60",
  medium:
    "bg-violet-100 text-violet-800 border border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/60",
  low: "bg-stone-100 text-stone-700 border border-stone-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

const STATUS_BADGE: Record<TicketStatus, string> = {
  triage:
    "bg-amber-100 text-amber-900 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60",
  open: "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300",
  in_progress:
    "bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300",
  waiting:
    "bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300",
  resolved:
    "bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300",
  closed: "bg-stone-200 text-stone-700 dark:bg-slate-800 dark:text-slate-300",
};

function isTicketOverdue(dueDate: string | null, status: TicketStatus): boolean {
  if (!dueDate || status === "resolved" || status === "closed") return false;
  return dueDate < new Date().toISOString().slice(0, 10);
}

export function TicketsBoard({
  tickets,
  stats,
  filters,
  members,
  currentUserId,
  memberRole,
}: TicketsBoardProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [state, formAction, isCreating] = useActionState<
    TicketActionState,
    FormData
  >(createTicketAction, null);
  const [isPending, startTransition] = useTransition();
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (state?.success) {
      formRef.current?.reset();
    }
  }, [state]);

  const canCreate = hasTicketPermission(memberRole, "create");
  const canEdit = hasTicketPermission(memberRole, "edit");
  const canAssign = hasTicketPermission(memberRole, "assign");
  const canUpdateStatus = hasTicketPermission(memberRole, "update_status");
  const canDelete = hasTicketPermission(memberRole, "delete");
  const visibilityMode = getTicketVisibilityMode(memberRole);
  const showTriageKpi = visibilityMode !== "technician";
  const roleMeta = ORG_ROLE_META[memberRole];

  function applyUrlFilters(next: Partial<Required<TicketFilters>>) {
    const merged: Required<TicketFilters> = {
      query: next.query ?? searchRef.current?.value ?? "",
      status: next.status ?? filters.status,
      priority: next.priority ?? filters.priority,
      category: next.category ?? filters.category,
      scope: next.scope ?? filters.scope,
    };
    const params = new URLSearchParams();
    if (merged.query.trim()) params.set("q", merged.query.trim());
    if (merged.status !== "all") params.set("status", merged.status);
    if (merged.priority !== "all") params.set("priority", merged.priority);
    if (merged.category !== "all") params.set("category", merged.category);
    if (merged.scope !== "all") params.set("scope", merged.scope);
    const qs = params.toString();
    router.replace(qs ? `/dashboard?${qs}` : "/dashboard");
  }

  function handleClearFilters() {
    if (searchRef.current) searchRef.current.value = "";
    router.replace("/dashboard");
  }

  const hasActiveFilters =
    Boolean(filters.query) ||
    filters.status !== "all" ||
    filters.priority !== "all" ||
    filters.category !== "all" ||
    filters.scope !== "all";

  return (
    <div className="space-y-6">
      {/* Banner de permisos según rol */}
      <div className="surface-subtle flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-0.5 font-medium ${roleMeta.badgeClass}`}
          >
            Tu rol: {roleMeta.label}
          </span>
          <span className="text-slate-600 dark:text-slate-300">
            {roleMeta.summary}
          </span>
        </div>
        <Link
          href="/organization"
          className="font-medium text-violet-700 underline underline-offset-4 hover:text-violet-900 dark:text-violet-300"
        >
          Gestionar equipo
        </Link>
      </div>

      {/* KPIs de Operación */}
      <div
        className={`grid grid-cols-2 gap-3 sm:grid-cols-4 ${
          showTriageKpi ? "lg:grid-cols-7" : "lg:grid-cols-6"
        }`}
      >
        {showTriageKpi && (
          <div className="surface-subtle rounded-xl p-3">
            <p className="text-[11px] font-medium uppercase text-slate-500">
              Por revisar
            </p>
            <p className="mt-1 text-xl font-semibold text-amber-700 dark:text-amber-400">
              {stats.triage}
            </p>
          </div>
        )}
        <div className="surface-subtle rounded-xl p-3">
          <p className="text-[11px] font-medium uppercase text-slate-500">
            Abiertos
          </p>
          <p className="mt-1 text-xl font-semibold text-sky-600 dark:text-sky-400">
            {stats.open}
          </p>
        </div>
        <div className="surface-subtle rounded-xl p-3">
          <p className="text-[11px] font-medium uppercase text-slate-500">
            En progreso
          </p>
          <p className="mt-1 text-xl font-semibold text-violet-600 dark:text-violet-400">
            {stats.inProgress}
          </p>
        </div>
        <div className="surface-subtle rounded-xl p-3">
          <p className="text-[11px] font-medium uppercase text-slate-500">
            En espera
          </p>
          <p className="mt-1 text-xl font-semibold text-amber-600 dark:text-amber-400">
            {stats.waiting}
          </p>
        </div>
        <div className="surface-subtle rounded-xl p-3">
          <p className="text-[11px] font-medium uppercase text-slate-500">
            Sin asignar
          </p>
          <p className="mt-1 text-xl font-semibold text-teal-600 dark:text-teal-400">
            {stats.unassigned}
          </p>
        </div>
        <div className="surface-subtle rounded-xl p-3">
          <p className="text-[11px] font-medium uppercase text-slate-500">
            Urgentes
          </p>
          <p className="mt-1 text-xl font-semibold text-rose-600 dark:text-rose-400">
            {stats.urgentOpen}
          </p>
        </div>
        <div className="surface-subtle rounded-xl p-3">
          <p className="text-[11px] font-medium uppercase text-slate-500">
            Vencidos SLA
          </p>
          <p className="mt-1 text-xl font-semibold text-red-600 dark:text-red-400">
            {stats.overdue}
          </p>
        </div>
      </div>

      {/* Formulario crear ticket */}
      {canCreate && (
        <form
          ref={formRef}
          action={formAction}
          className="surface-subtle space-y-3 rounded-xl p-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Nuevo Ticket / Orden de Trabajo
            </h2>
            {state?.success && (
              <span className="text-xs font-medium text-teal-700 dark:text-teal-300">
                {state.success}
              </span>
            )}
          </div>

          {state?.error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
            >
              {state.error}
            </div>
          )}

          {visibilityMode === "own" && (
            <p className="rounded-lg border border-amber-200/90 bg-amber-50/80 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
              Tu solicitud ingresará en estado <strong>Por revisar</strong> para
              que el Coordinador la valide, complete detalles y la asigne al
              equipo técnico.
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              name="title"
              type="text"
              required
              maxLength={140}
              placeholder="Asunto (ej. Falla en impresora de recepción)..."
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-violet-600 dark:border-slate-700 dark:bg-slate-900"
            />
            <input
              name="requesterName"
              type="text"
              maxLength={100}
              placeholder="Solicitante / Área (ej. Bodega 2 - Ana López)"
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-violet-600 dark:border-slate-700 dark:bg-slate-900"
            />
          </div>

          <textarea
            name="description"
            rows={2}
            maxLength={1500}
            placeholder="Describe el problema, equipo afectado o pasos para reproducirlo..."
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-violet-600 dark:border-slate-700 dark:bg-slate-900"
          />

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              Categoría:
              <select
                name="category"
                defaultValue="software"
                className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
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
                name="priority"
                defaultValue="medium"
                className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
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
                name="dueDate"
                type="date"
                className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </label>

            {canAssign && (
              <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                Asignar a:
                <select
                  name="assignedToId"
                  defaultValue=""
                  className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value="">Sin asignar</option>
                  {members.map((m) => (
                    <option key={m.userId} value={m.userId}>
                      {m.name} ({ORG_ROLE_META[m.role]?.label ?? m.role})
                    </option>
                  ))}
                </select>
              </label>
            )}

            <button
              type="submit"
              disabled={isCreating}
              className="btn-primary ml-auto cursor-pointer rounded-xl px-4 py-2 text-sm font-medium transition disabled:opacity-60"
            >
              {isCreating ? "Creando ticket..." : "Crear ticket"}
            </button>
          </div>
        </form>
      )}

      {/* Barra de búsqueda y filtros */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          applyUrlFilters({ query: searchRef.current?.value ?? "" });
        }}
        className="flex flex-wrap items-center gap-2 rounded-xl border border-stone-200/80 bg-white/80 p-3 dark:border-slate-800 dark:bg-slate-900/70"
      >
        <input
          ref={searchRef}
          key={filters.query}
          type="search"
          defaultValue={filters.query}
          placeholder="Buscar por código (TK-001), asunto o solicitante..."
          className="min-w-[210px] flex-1 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-violet-600 dark:border-slate-700 dark:bg-slate-950"
        />

        {visibilityMode !== "own" && (
          <select
            aria-label="Filtrar por alcance"
            value={filters.scope}
            onChange={(e) =>
              applyUrlFilters({ scope: e.target.value as TicketScope })
            }
            className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="all">Todos visibles</option>
            <option value="mine">Asignados a mí</option>
            <option value="unassigned">Sin asignar</option>
          </select>
        )}

        <select
          aria-label="Filtrar por estado"
          value={filters.status}
          onChange={(e) =>
            applyUrlFilters({ status: e.target.value as "all" | TicketStatus })
          }
          className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
        >
          <option value="all">Todos los estados</option>
          {TICKET_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrar por prioridad"
          value={filters.priority}
          onChange={(e) =>
            applyUrlFilters({
              priority: e.target.value as "all" | TicketPriority,
            })
          }
          className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
        >
          <option value="all">Todas las prioridades</option>
          {TICKET_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {PRIORITY_LABELS[p]}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrar por categoría"
          value={filters.category}
          onChange={(e) =>
            applyUrlFilters({
              category: e.target.value as "all" | TicketCategory,
            })
          }
          className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
        >
          <option value="all">Todas las categorías</option>
          {TICKET_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>

        <button
          type="submit"
          className="cursor-pointer rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-stone-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Buscar
        </button>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleClearFilters}
            className="cursor-pointer rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            Limpiar
          </button>
        )}
      </form>

      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
        >
          {actionError}
        </div>
      )}

      {/* Listado de Tickets */}
      {tickets.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
          {hasActiveFilters
            ? "No hay tickets que coincidan con esos filtros."
            : "Aún no hay tickets en esta empresa. Crea el primer caso arriba."}
        </div>
      ) : (
        <ul className="space-y-3">
          {tickets.map((t) => {
            const overdue = isTicketOverdue(t.dueDate, t.status);
            const canClaim =
              memberRole === "technician" && t.assignedToId === null;

            return (
              <li
                key={t.id}
                className="overflow-hidden rounded-xl border border-stone-200/90 bg-white/85 p-4 transition hover:border-violet-300 dark:border-slate-800 dark:bg-slate-900/75 dark:hover:border-violet-800/70"
              >
                <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="shrink-0 rounded-md bg-slate-900 px-2 py-0.5 font-mono text-xs font-semibold text-white dark:bg-slate-100 dark:text-slate-900">
                        {t.code}
                      </span>
                      <Link
                        href={`/dashboard/tickets/${t.id}`}
                        className="min-w-0 wrap-anywhere text-sm font-semibold text-slate-900 hover:text-violet-700 dark:text-slate-100 dark:hover:text-violet-300"
                      >
                        {t.title}
                      </Link>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${PRIORITY_BADGE[t.priority]}`}
                      >
                        {PRIORITY_LABELS[t.priority]}
                      </span>
                      <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {CATEGORY_LABELS[t.category]}
                      </span>
                      {t.dueDate && (
                        <span
                          className={
                            overdue
                              ? "rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-medium text-red-700 dark:bg-red-950/60 dark:text-red-300"
                              : "rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                          }
                        >
                          {overdue
                            ? `Vencido: ${t.dueDate}`
                            : `SLA: ${t.dueDate}`}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        Responsable:{" "}
                        <strong className="font-medium text-slate-700 dark:text-slate-200">
                          {t.assignedToName ?? "Sin asignar"}
                        </strong>
                      </span>
                      {t.requesterName && (
                        <span className="wrap-anywhere">
                          Solicita: {t.requesterName}
                        </span>
                      )}
                      <span>Notas: {t.commentCount}</span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {canUpdateStatus ? (
                      <select
                        aria-label={`Estado de ${t.code}`}
                        value={t.status}
                        disabled={isPending}
                        onChange={(e) => {
                          setActionError(null);
                          startTransition(async () => {
                            const res = await updateTicketStatusAction(
                              t.id,
                              e.target.value as TicketStatus,
                            );
                            if (res.error) setActionError(res.error);
                          });
                        }}
                        className="rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
                      >
                        {TICKET_STATUSES.filter(
                          (s) => s !== "triage" || canEdit || t.status === "triage",
                        ).map((s) => (
                          <option key={s} value={s}>
                            {STATUS_LABELS[s]}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE[t.status]}`}
                      >
                        {STATUS_LABELS[t.status]}
                      </span>
                    )}

                    {canAssign ? (
                      <select
                        aria-label={`Asignar ${t.code}`}
                        value={t.assignedToId ?? ""}
                        disabled={isPending}
                        onChange={(e) => {
                          setActionError(null);
                          startTransition(async () => {
                            const res = await assignTicketAction(
                              t.id,
                              e.target.value || null,
                            );
                            if (res.error) setActionError(res.error);
                          });
                        }}
                        className="rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
                      >
                        <option value="">Sin asignar</option>
                        {members.map((m) => (
                          <option key={m.userId} value={m.userId}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      canClaim && (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => {
                            setActionError(null);
                            startTransition(async () => {
                              const res = await assignTicketAction(
                                t.id,
                                currentUserId,
                              );
                              if (res.error) setActionError(res.error);
                            });
                          }}
                          className="cursor-pointer rounded-lg border border-teal-300 bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-300"
                        >
                          Tomar ticket
                        </button>
                      )
                    )}

                    <Link
                      href={`/dashboard/tickets/${t.id}`}
                      className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-stone-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Bitácora →
                    </Link>

                    {canDelete &&
                      (confirmDeleteId === t.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => {
                              setActionError(null);
                              startTransition(async () => {
                                const res = await deleteTicketAction(t.id);
                                if (res.error) setActionError(res.error);
                                setConfirmDeleteId(null);
                              });
                            }}
                            className="cursor-pointer rounded-lg bg-red-600 px-2 py-1 text-xs font-medium text-white"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="cursor-pointer rounded-lg border border-stone-300 px-2 py-1 text-xs dark:border-slate-700"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(t.id)}
                          className="cursor-pointer rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                        >
                          Eliminar
                        </button>
                      ))}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
