import "server-only";
import { randomUUID } from "node:crypto";
import { pool } from "./db";

export type TaskRecord = {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  completed: boolean;
  createdAt: Date;
  updatedAt: Date;
};

/**
 * Lista todas las tareas que pertenecen únicamente al usuario autenticado.
 */
export async function listTasksByUser(userId: string): Promise<TaskRecord[]> {
  const { rows } = await pool.query<TaskRecord>(
    `SELECT "id", "userId", "title", "description", "completed", "createdAt", "updatedAt"
     FROM "task"
     WHERE "userId" = $1
     ORDER BY "completed" ASC, "createdAt" DESC`,
    [userId],
  );
  return rows;
}

/**
 * Crea una nueva tarea en PostgreSQL vinculada al usuario actual.
 */
export async function createTask(
  userId: string,
  title: string,
  description: string | null,
): Promise<TaskRecord> {
  const id = randomUUID();
  const { rows } = await pool.query<TaskRecord>(
    `INSERT INTO "task" ("id", "userId", "title", "description")
     VALUES ($1, $2, $3, $4)
     RETURNING "id", "userId", "title", "description", "completed", "createdAt", "updatedAt"`,
    [id, userId, title, description],
  );
  return rows[0];
}

/**
 * Alterna el estado completed verificando que la tarea pertenezca al usuario.
 */
export async function toggleTask(userId: string, taskId: string): Promise<boolean> {
  const { rowCount } = await pool.query(
    `UPDATE "task"
     SET "completed" = NOT "completed", "updatedAt" = CURRENT_TIMESTAMP
     WHERE "id" = $1 AND "userId" = $2`,
    [taskId, userId],
  );
  return (rowCount ?? 0) > 0;
}

/**
 * Actualiza título y descripción verificando pertenencia al usuario.
 */
export async function updateTask(
  userId: string,
  taskId: string,
  title: string,
  description: string | null,
): Promise<boolean> {
  const { rowCount } = await pool.query(
    `UPDATE "task"
     SET "title" = $3, "description" = $4, "updatedAt" = CURRENT_TIMESTAMP
     WHERE "id" = $1 AND "userId" = $2`,
    [taskId, userId, title, description],
  );
  return (rowCount ?? 0) > 0;
}

/**
 * Elimina una tarea verificando pertenencia al usuario.
 */
export async function deleteTask(userId: string, taskId: string): Promise<boolean> {
  const { rowCount } = await pool.query(
    `DELETE FROM "task"
     WHERE "id" = $1 AND "userId" = $2`,
    [taskId, userId],
  );
  return (rowCount ?? 0) > 0;
}
