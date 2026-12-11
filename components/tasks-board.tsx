"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import {
  changeTaskStatusAction,
  createTaskAction,
  deleteTaskAction,
  toggleTaskAction,
  updateTaskAction,
  type TaskActionState,
} from "@/app/actions/tasks";
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type TaskFilters,
  type TaskItem,
  type TaskPriority,
  type TaskStats,
  type TaskStatus,
} from "@/lib/task-types";

type TasksBoardProps = {
  tasks: TaskItem[];
  stats: TaskStats;
  filters: Required<TaskFilters>;
};

const PRIORITY_BADGE_CLASS: Record<TaskPriority, string> = {
  high: "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300",
  medium: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  low: "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300",
};

function isOverdue(dueDate: string | null, status: TaskStatus): boolean {
  if (!dueDate || status === "done") return false;
  const todayIso = new Date().toISOString().slice(0, 10);
  return dueDate < todayIso;
}

export function TasksBoard({ tasks, stats, filters }: TasksBoardProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, isCreating] = useActionState<TaskActionState, FormData>(
    createTaskAction,
    null,
  );
  const [isPending, startTransition] = useTransition();

  const searchInputRef = useRef<HTMLInputElement>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editPriority, setEditPriority] = useState<TaskPriority>("medium");
  const [editStatus, setEditStatus] = useState<TaskStatus>("todo");
  const [editDueDate, setEditDueDate] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    if (state?.success) {
      formRef.current?.reset();
    }
  }, [state]);

  function applyUrlFilters(next: Partial<Required<TaskFilters>>) {
    const merged: Required<TaskFilters> = {
      query: next.query ?? searchInputRef.current?.value ?? "",
      status: next.status ?? filters.status,
      priority: next.priority ?? filters.priority,
    };
    const params = new URLSearchParams();
    if (merged.query.trim()) params.set("q", merged.query.trim());
    if (merged.status !== "all") params.set("status", merged.status);
    if (merged.priority !== "all") params.set("priority", merged.priority);
    const qs = params.toString();
    router.replace(qs ? `/dashboard?${qs}` : "/dashboard");
  }

  function handleSearchSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    applyUrlFilters({ query: searchInputRef.current?.value ?? "" });
  }

  function handleClearFilters() {
    if (searchInputRef.current) {
      searchInputRef.current.value = "";
    }
    router.replace("/dashboard");
  }

  function startEdit(task: TaskItem) {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditDescription(task.description ?? "");
    setEditPriority(task.priority);
    setEditStatus(task.status);
    setEditDueDate(task.dueDate ?? "");
    setEditError(null);
  }

  function handleSaveEdit(taskId: string) {
    setEditError(null);
    startTransition(async () => {
      const res = await updateTaskAction(taskId, {
        title: editTitle,
        description: editDescription,
        priority: editPriority,
        status: editStatus,
        dueDate: editDueDate,
      });
      if (res.error) {
        setEditError(res.error);
        return;
      }
      setEditingId(null);
    });
  }

  const hasActiveFilters =
    Boolean(filters.query) ||
    filters.status !== "all" ||
    filters.priority !== "all";

  return (
    <div className="space-y-6">
      {/* Métricas agregadas calculadas en PostgreSQL */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950">
          <p className="text-[11px] font-medium uppercase text-zinc-500">Total</p>
          <p className="mt-1 text-xl font-semibold text-zinc-900 dark:text-zinc-100">
            {stats.total}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950">
          <p className="text-[11px] font-medium uppercase text-zinc-500">
            Por hacer
          </p>
          <p className="mt-1 text-xl font-semibold text-zinc-900 dark:text-zinc-100">
            {stats.todo}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950">
          <p className="text-[11px] font-medium uppercase text-zinc-500">
            En progreso
          </p>
          <p className="mt-1 text-xl font-semibold text-amber-600 dark:text-amber-400">
            {stats.inProgress}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950">
          <p className="text-[11px] font-medium uppercase text-zinc-500">
            Completadas
          </p>
          <p className="mt-1 text-xl font-semibold text-emerald-600 dark:text-emerald-400">
            {stats.done}
          </p>
        </div>
        <div className="col-span-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3 sm:col-span-1 dark:border-zinc-800 dark:bg-zinc-950">
          <p className="text-[11px] font-medium uppercase text-zinc-500">
            Prioridad alta
          </p>
          <p className="mt-1 text-xl font-semibold text-red-600 dark:text-red-400">
            {stats.highPriorityOpen}
          </p>
        </div>
      </div>

      {/* Formulario para crear tarea */}
      <form
        ref={formRef}
        action={formAction}
        className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950"
      >
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Nueva tarea (Server Action → PostgreSQL)
        </h2>

        {state?.error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
          >
            {state.error}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <input
            name="title"
            type="text"
            required
            maxLength={120}
            placeholder="Título de la tarea..."
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-100"
          />
          <input
            name="description"
            type="text"
            maxLength={500}
            placeholder="Descripción opcional..."
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-100"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
            Prioridad:
            <select
              name="priority"
              defaultValue="medium"
              className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm text-zinc-900 outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              {TASK_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABELS[p]}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
            Fecha límite:
            <input
              name="dueDate"
              type="date"
              className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm text-zinc-900 outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </label>

          <button
            type="submit"
            disabled={isCreating}
            className="ml-auto cursor-pointer rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {isCreating ? "Guardando..." : "Agregar tarea"}
          </button>
        </div>
      </form>

      {/* Barra de búsqueda y filtros por URL */}
      <form
        onSubmit={handleSearchSubmit}
        className="flex flex-wrap items-center gap-2.5 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <input
          ref={searchInputRef}
          key={filters.query}
          type="search"
          defaultValue={filters.query}
          placeholder="Buscar por título o descripción..."
          className="min-w-[200px] flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:focus:border-zinc-100"
        />

        <select
          aria-label="Filtrar por estado"
          value={filters.status}
          onChange={(e) =>
            applyUrlFilters({ status: e.target.value as "all" | TaskStatus })
          }
          className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950"
        >
          <option value="all">Todos los estados</option>
          {TASK_STATUSES.map((s) => (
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
              priority: e.target.value as "all" | TaskPriority,
            })
          }
          className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950"
        >
          <option value="all">Todas las prioridades</option>
          {TASK_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              Prioridad {PRIORITY_LABELS[p]}
            </option>
          ))}
        </select>

        <button
          type="submit"
          className="cursor-pointer rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          Buscar
        </button>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleClearFilters}
            className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            Limpiar
          </button>
        )}
      </form>

      {/* Lista de tareas */}
      {tasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
          {hasActiveFilters
            ? "No hay tareas que coincidan con los filtros actuales."
            : "Todavía no tienes tareas guardadas. Crea la primera arriba y se almacenará en Neon Postgres."}
        </div>
      ) : (
        <ul className="space-y-2.5">
          {tasks.map((task) => {
            const isEditing = editingId === task.id;
            const overdue = isOverdue(task.dueDate, task.status);

            return (
              <li
                key={task.id}
                className="rounded-xl border border-zinc-200 bg-white p-4 transition dark:border-zinc-800 dark:bg-zinc-900"
              >
                {isEditing ? (
                  <div className="space-y-3">
                    {editError && (
                      <p className="text-xs text-red-600 dark:text-red-400">
                        {editError}
                      </p>
                    )}
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <input
                        type="text"
                        value={editTitle}
                        maxLength={120}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950"
                      />
                      <input
                        type="text"
                        value={editDescription}
                        maxLength={500}
                        onChange={(e) => setEditDescription(e.target.value)}
                        placeholder="Descripción opcional"
                        className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <select
                        value={editPriority}
                        onChange={(e) =>
                          setEditPriority(e.target.value as TaskPriority)
                        }
                        className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                      >
                        {TASK_PRIORITIES.map((p) => (
                          <option key={p} value={p}>
                            Prioridad {PRIORITY_LABELS[p]}
                          </option>
                        ))}
                      </select>
                      <select
                        value={editStatus}
                        onChange={(e) =>
                          setEditStatus(e.target.value as TaskStatus)
                        }
                        className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                      >
                        {TASK_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {STATUS_LABELS[s]}
                          </option>
                        ))}
                      </select>
                      <input
                        type="date"
                        value={editDueDate}
                        onChange={(e) => setEditDueDate(e.target.value)}
                        className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                      />
                      <div className="ml-auto flex gap-2">
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleSaveEdit(task.id)}
                          className="cursor-pointer rounded-lg bg-zinc-900 px-3 py-1 text-xs font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
                        >
                          Guardar
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="cursor-pointer rounded-lg border border-zinc-300 px-3 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:text-zinc-300"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={task.completed}
                        disabled={isPending}
                        aria-label={`Marcar "${task.title}" como completada`}
                        onChange={() =>
                          startTransition(() => toggleTaskAction(task.id))
                        }
                        className="mt-1 h-4 w-4 cursor-pointer rounded border-zinc-300 accent-zinc-900 dark:accent-zinc-100"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p
                            className={
                              task.completed
                                ? "text-sm font-medium text-zinc-400 line-through dark:text-zinc-500"
                                : "text-sm font-medium text-zinc-900 dark:text-zinc-100"
                            }
                          >
                            {task.title}
                          </p>
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${PRIORITY_BADGE_CLASS[task.priority]}`}
                          >
                            {PRIORITY_LABELS[task.priority]}
                          </span>
                          {task.dueDate && (
                            <span
                              className={
                                overdue
                                  ? "inline-flex rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-medium text-red-700 dark:bg-red-950/60 dark:text-red-300"
                                  : "inline-flex rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                              }
                            >
                              {overdue ? `Vencida: ${task.dueDate}` : `Límite: ${task.dueDate}`}
                            </span>
                          )}
                        </div>
                        {task.description && (
                          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                            {task.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <select
                        aria-label={`Estado de "${task.title}"`}
                        value={task.status}
                        disabled={isPending}
                        onChange={(e) =>
                          startTransition(() =>
                            changeTaskStatusAction(
                              task.id,
                              e.target.value as TaskStatus,
                            ),
                          )
                        }
                        className="rounded-md border border-zinc-300 bg-white px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                      >
                        {TASK_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {STATUS_LABELS[s]}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => startEdit(task)}
                        className="cursor-pointer rounded-md px-2 py-1 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() =>
                          startTransition(() => deleteTaskAction(task.id))
                        }
                        className="cursor-pointer rounded-md px-2 py-1 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/40"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
