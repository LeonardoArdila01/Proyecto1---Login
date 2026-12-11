"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import {
  createTaskAction,
  deleteTaskAction,
  toggleTaskAction,
  updateTaskAction,
  type TaskActionState,
} from "@/app/actions/tasks";

export type TaskItem = {
  id: string;
  title: string;
  description: string | null;
  completed: boolean;
  createdAt: string;
};

type TasksBoardProps = {
  tasks: TaskItem[];
};

export function TasksBoard({ tasks }: TasksBoardProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, isCreating] = useActionState<TaskActionState, FormData>(
    createTaskAction,
    null,
  );
  const [isPending, startTransition] = useTransition();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    if (state?.success) {
      formRef.current?.reset();
    }
  }, [state]);

  const completedCount = tasks.filter((t) => t.completed).length;

  function startEdit(task: TaskItem) {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditDescription(task.description ?? "");
    setEditError(null);
  }

  function handleSaveEdit(taskId: string) {
    setEditError(null);
    startTransition(async () => {
      const res = await updateTaskAction(taskId, editTitle, editDescription);
      if (res.error) {
        setEditError(res.error);
        return;
      }
      setEditingId(null);
    });
  }

  return (
    <div className="space-y-6">
      <form
        ref={formRef}
        action={formAction}
        className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Nueva tarea (Server Action → PostgreSQL)
          </h2>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {completedCount}/{tasks.length} completadas
          </span>
        </div>

        {state?.error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
          >
            {state.error}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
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
          <button
            type="submit"
            disabled={isCreating}
            className="cursor-pointer rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {isCreating ? "Guardando..." : "Agregar"}
          </button>
        </div>
      </form>

      {tasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
          Todavía no tienes tareas guardadas. Crea la primera arriba y se
          almacenará en la tabla <code className="font-mono">task</code> de
          Neon Postgres.
        </div>
      ) : (
        <ul className="space-y-2.5">
          {tasks.map((task) => {
            const isEditing = editingId === task.id;

            return (
              <li
                key={task.id}
                className="rounded-xl border border-zinc-200 bg-white p-4 transition dark:border-zinc-800 dark:bg-zinc-900"
              >
                {isEditing ? (
                  <div className="space-y-2.5">
                    {editError && (
                      <p className="text-xs text-red-600 dark:text-red-400">
                        {editError}
                      </p>
                    )}
                    <input
                      type="text"
                      value={editTitle}
                      maxLength={120}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950"
                    />
                    <input
                      type="text"
                      value={editDescription}
                      maxLength={500}
                      onChange={(e) => setEditDescription(e.target.value)}
                      placeholder="Descripción opcional"
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950"
                    />
                    <div className="flex gap-2">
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
                ) : (
                  <div className="flex items-start justify-between gap-4">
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
                        <p
                          className={
                            task.completed
                              ? "text-sm font-medium text-zinc-400 line-through dark:text-zinc-500"
                              : "text-sm font-medium text-zinc-900 dark:text-zinc-100"
                          }
                        >
                          {task.title}
                        </p>
                        {task.description && (
                          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                            {task.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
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
