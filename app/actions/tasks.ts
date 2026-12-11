"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/session";
import { createTask, deleteTask, toggleTask, updateTask } from "@/lib/tasks";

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

export async function createTaskAction(
  _prevState: TaskActionState,
  formData: FormData,
): Promise<TaskActionState> {
  const session = await requireSession();
  const title = String(formData.get("title") ?? "").trim();
  const rawDescription = String(formData.get("description") ?? "").trim();

  if (!title) {
    return { error: "El título de la tarea es obligatorio." };
  }
  if (title.length > 120) {
    return { error: "El título no puede superar los 120 caracteres." };
  }
  if (rawDescription.length > 500) {
    return { error: "La descripción no puede superar los 500 caracteres." };
  }

  await createTask(session.user.id, title, rawDescription || null);
  revalidatePath("/dashboard");
  return { success: "Tarea creada." };
}

export async function toggleTaskAction(taskId: string): Promise<void> {
  const session = await requireSession();
  if (!taskId) return;
  await toggleTask(session.user.id, taskId);
  revalidatePath("/dashboard");
}

export async function updateTaskAction(
  taskId: string,
  title: string,
  description: string,
): Promise<{ error?: string }> {
  const session = await requireSession();
  const cleanTitle = title.trim();
  const cleanDescription = description.trim();

  if (!taskId || !cleanTitle) {
    return { error: "El título es obligatorio." };
  }
  if (cleanTitle.length > 120) {
    return { error: "El título no puede superar los 120 caracteres." };
  }

  const updated = await updateTask(
    session.user.id,
    taskId,
    cleanTitle,
    cleanDescription || null,
  );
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
