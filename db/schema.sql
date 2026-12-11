-- Tabla de tareas privadas por usuario (vinculada a la tabla "user" de Better Auth)
CREATE TABLE IF NOT EXISTS "task" (
  "id" text NOT NULL PRIMARY KEY,
  "userId" text NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE,
  "title" text NOT NULL,
  "description" text,
  "completed" boolean NOT NULL DEFAULT false,
  "status" text NOT NULL DEFAULT 'todo',
  "priority" text NOT NULL DEFAULT 'medium',
  "dueDate" date,
  "createdAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE "task" ADD COLUMN IF NOT EXISTS "status" text NOT NULL DEFAULT 'todo';
ALTER TABLE "task" ADD COLUMN IF NOT EXISTS "priority" text NOT NULL DEFAULT 'medium';
ALTER TABLE "task" ADD COLUMN IF NOT EXISTS "dueDate" date;

UPDATE "task" SET "status" = 'done' WHERE "completed" = true AND "status" <> 'done';

CREATE INDEX IF NOT EXISTS "task_userId_idx" ON "task" ("userId");
CREATE INDEX IF NOT EXISTS "task_userId_status_idx" ON "task" ("userId", "status");
