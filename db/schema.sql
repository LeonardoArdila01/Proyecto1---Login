-- Tabla de tareas personales (mantenida por compatibilidad)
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

CREATE INDEX IF NOT EXISTS "task_userId_idx" ON "task" ("userId");
CREATE INDEX IF NOT EXISTS "task_userId_status_idx" ON "task" ("userId", "status");

-- Plataforma de Soporte Técnico / Operaciones: Tickets por Organización
CREATE TABLE IF NOT EXISTS "ticket" (
  "id" text NOT NULL PRIMARY KEY,
  "organizationId" text NOT NULL REFERENCES "organization" ("id") ON DELETE CASCADE,
  "code" text NOT NULL,
  "title" text NOT NULL,
  "description" text,
  "category" text NOT NULL DEFAULT 'software',
  "priority" text NOT NULL DEFAULT 'medium',
  "status" text NOT NULL DEFAULT 'open',
  "requesterName" text,
  "createdById" text NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE,
  "assignedToId" text REFERENCES "user" ("id") ON DELETE SET NULL,
  "dueDate" date,
  "createdAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("organizationId", "code")
);

CREATE INDEX IF NOT EXISTS "ticket_org_status_idx" ON "ticket" ("organizationId", "status");
CREATE INDEX IF NOT EXISTS "ticket_assigned_idx" ON "ticket" ("assignedToId");

-- Bitácora de comentarios y notas técnicas en cada Ticket
CREATE TABLE IF NOT EXISTS "ticket_comment" (
  "id" text NOT NULL PRIMARY KEY,
  "ticketId" text NOT NULL REFERENCES "ticket" ("id") ON DELETE CASCADE,
  "authorId" text NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE,
  "body" text NOT NULL,
  "isInternal" boolean NOT NULL DEFAULT false,
  "createdAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "ticket_comment_ticket_idx" ON "ticket_comment" ("ticketId", "createdAt");

-- Historial automático de auditoría de cambios en cada Ticket
CREATE TABLE IF NOT EXISTS "ticket_activity" (
  "id" text NOT NULL PRIMARY KEY,
  "ticketId" text NOT NULL REFERENCES "ticket" ("id") ON DELETE CASCADE,
  "actorId" text REFERENCES "user" ("id") ON DELETE SET NULL,
  "action" text NOT NULL,
  "fromValue" text,
  "toValue" text,
  "createdAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "ticket_activity_ticket_idx" ON "ticket_activity" ("ticketId", "createdAt");
CREATE INDEX IF NOT EXISTS "ticket_activity_actor_idx" ON "ticket_activity" ("actorId");
