"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/session";
import {
  parseTaskPriority,
  parseTaskStatus,
  type TaskStatus,
} from "@/lib/task-types";
import {
  changeTaskStatus,
  createTask,
  deleteTask,
  toggleTask,
  updateTask,
} from "@/lib/tasks";

export type TaskActionState = {
  error?: string;
  success?: string;
} | null;

async function requireSession() {
  const session = await getServerSession();
  if (!session?.user) {
    redirect("/sign-in");
  }
  return session;
}

function normalizeDueDate(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : null;
}

export async function createTaskAction(
  _prevState: TaskActionState,
  formData: FormData,
): Promise<TaskActionState> {
  const session = await requireSession();
  const title = String(formData.get("title") ?? "").trim();
  const rawDescription = String(formData.get("description") ?? "").trim();
  const priority = parseTaskPriority(formData.get("priority"));
  const dueDate = normalizeDueDate(String(formData.get("dueDate") ?? ""));

  if (!title) {
    return { error: "El título de la tarea es obligatorio." };
  }
  if (title.length > 120) {
    return { error: "El título no puede superar los 120 caracteres." };
  }
  if (rawDescription.length > 500) {
    return { error: "La descripción no puede superar los 500 caracteres." };
  }

  await createTask(session.user.id, {
    title,
    description: rawDescription || null,
    priority,
    dueDate,
  });
  revalidatePath("/dashboard");
  return { success: "Tarea creada." };
}

export async function toggleTaskAction(taskId: string): Promise<void> {
  const session = await requireSession();
  if (!taskId) return;
  await toggleTask(session.user.id, taskId);
  revalidatePath("/dashboard");
}

export async function changeTaskStatusAction(
  taskId: string,
  nextStatus: TaskStatus,
): Promise<void> {
  const session = await requireSession();
  if (!taskId) return;
  await changeTaskStatus(session.user.id, taskId, parseTaskStatus(nextStatus));
  revalidatePath("/dashboard");
}

export async function updateTaskAction(
  taskId: string,
  input: {
    title: string;
    description: string;
    priority: string;
    status: string;
    dueDate: string;
  },
): Promise<{ error?: string }> {
  const session = await requireSession();
  const cleanTitle = input.title.trim();
  const cleanDescription = input.description.trim();

  if (!taskId || !cleanTitle) {
    return { error: "El título es obligatorio." };
  }
  if (cleanTitle.length > 120) {
    return { error: "El título no puede superar los 120 caracteres." };
  }
  if (cleanDescription.length > 500) {
    return { error: "La descripción no puede superar los 500 caracteres." };
  }

  const updated = await updateTask(session.user.id, taskId, {
    title: cleanTitle,
    description: cleanDescription || null,
    priority: parseTaskPriority(input.priority),
    status: parseTaskStatus(input.status),
    dueDate: normalizeDueDate(input.dueDate),
  });

  if (!updated) {
    return { error: "No se encontró la tarea o no tienes permiso." };
  }

  revalidatePath("/dashboard");
  return {};
}

export async function deleteTaskAction(taskId: string): Promise<void> {
  const session = await requireSession();
  if (!taskId) return;
  await deleteTask(session.user.id, taskId);
  revalidatePath("/dashboard");
}
