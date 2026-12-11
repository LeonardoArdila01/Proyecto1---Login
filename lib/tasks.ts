import "server-only";
import { randomUUID } from "node:crypto";
import { pool } from "./db";
import type {
  TaskFilters,
  TaskPriority,
  TaskStats,
  TaskStatus,
} from "./task-types";

export type TaskRecord = {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  completed: boolean;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type CreateTaskInput = {
  title: string;
  description: string | null;
  priority: TaskPriority;
  dueDate: string | null;
};

type UpdateTaskInput = CreateTaskInput & {
  status: TaskStatus;
};

const TASK_SELECT_COLUMNS = `
  "id",
  "userId",
  "title",
  "description",
  "completed",
  "status",
  "priority",
  TO_CHAR("dueDate", 'YYYY-MM-DD') AS "dueDate",
  "createdAt",
  "updatedAt"
`;

/**
 * Lista las tareas del usuario aplicando búsqueda y filtros mediante parámetros SQL seguros.
 */
export async function listTasksByUser(
  userId: string,
  filters: TaskFilters = {},
): Promise<TaskRecord[]> {
  const conditions: string[] = [`"userId" = $1`];
  const params: unknown[] = [userId];

  if (filters.status && filters.status !== "all") {
    params.push(filters.status);
    conditions.push(`"status" = $${params.length}`);
  }

  if (filters.priority && filters.priority !== "all") {
    params.push(filters.priority);
    conditions.push(`"priority" = $${params.length}`);
  }

  const cleanQuery = filters.query?.trim();
  if (cleanQuery) {
    params.push(`%${cleanQuery}%`);
    const idx = params.length;
    conditions.push(
      `("title" ILIKE $${idx} OR COALESCE("description", '') ILIKE $${idx})`,
    );
  }

  const { rows } = await pool.query<TaskRecord>(
    `SELECT ${TASK_SELECT_COLUMNS}
     FROM "task"
     WHERE ${conditions.join(" AND ")}
     ORDER BY
       CASE "status" WHEN 'in_progress' THEN 1 WHEN 'todo' THEN 2 ELSE 3 END,
       CASE "priority" WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
       "dueDate" ASC NULLS LAST,
       "createdAt" DESC`,
    params,
  );
  return rows;
}

/**
 * Calcula métricas agregadas en PostgreSQL para el tablero del usuario.
 */
export async function getTaskStatsByUser(userId: string): Promise<TaskStats> {
  const { rows } = await pool.query<{
    total: number;
    todo: number;
    inProgress: number;
    done: number;
    highPriorityOpen: number;
  }>(
    `SELECT
       COUNT(*)::int AS "total",
       COUNT(*) FILTER (WHERE "status" = 'todo')::int AS "todo",
       COUNT(*) FILTER (WHERE "status" = 'in_progress')::int AS "inProgress",
       COUNT(*) FILTER (WHERE "status" = 'done')::int AS "done",
       COUNT(*) FILTER (WHERE "priority" = 'high' AND "status" <> 'done')::int AS "highPriorityOpen"
     FROM "task"
     WHERE "userId" = $1`,
    [userId],
  );
  return (
    rows[0] ?? {
      total: 0,
      todo: 0,
      inProgress: 0,
      done: 0,
      highPriorityOpen: 0,
    }
  );
}

/**
 * Crea una nueva tarea en PostgreSQL vinculada al usuario actual.
 */
export async function createTask(
  userId: string,
  input: CreateTaskInput,
): Promise<TaskRecord> {
  const id = randomUUID();
  const { rows } = await pool.query<TaskRecord>(
    `INSERT INTO "task" ("id", "userId", "title", "description", "priority", "dueDate", "status", "completed")
     VALUES ($1, $2, $3, $4, $5, $6, 'todo', false)
     RETURNING ${TASK_SELECT_COLUMNS}`,
    [id, userId, input.title, input.description, input.priority, input.dueDate],
  );
  return rows[0];
}

/**
 * Cambia el estado de una tarea y sincroniza el booleano completed.
 */
export async function changeTaskStatus(
  userId: string,
  taskId: string,
  status: TaskStatus,
): Promise<boolean> {
  const completed = status === "done";
  const { rowCount } = await pool.query(
    `UPDATE "task"
     SET "status" = $3, "completed" = $4, "updatedAt" = CURRENT_TIMESTAMP
     WHERE "id" = $1 AND "userId" = $2`,
    [taskId, userId, status, completed],
  );
  return (rowCount ?? 0) > 0;
}

/**
 * Alterna entre completada (done) y pendiente (todo) verificando pertenencia.
 */
export async function toggleTask(userId: string, taskId: string): Promise<boolean> {
  const { rowCount } = await pool.query(
    `UPDATE "task"
     SET
       "completed" = NOT "completed",
       "status" = CASE WHEN NOT "completed" THEN 'done' ELSE 'todo' END,
       "updatedAt" = CURRENT_TIMESTAMP
     WHERE "id" = $1 AND "userId" = $2`,
    [taskId, userId],
  );
  return (rowCount ?? 0) > 0;
}

/**
 * Actualiza los campos de una tarea verificando pertenencia al usuario.
 */
export async function updateTask(
  userId: string,
  taskId: string,
  input: UpdateTaskInput,
): Promise<boolean> {
  const completed = input.status === "done";
  const { rowCount } = await pool.query(
    `UPDATE "task"
     SET
       "title" = $3,
       "description" = $4,
       "priority" = $5,
       "status" = $6,
       "completed" = $7,
       "dueDate" = $8,
       "updatedAt" = CURRENT_TIMESTAMP
     WHERE "id" = $1 AND "userId" = $2`,
    [
      taskId,
      userId,
      input.title,
      input.description,
      input.priority,
      input.status,
      completed,
      input.dueDate,
    ],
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
