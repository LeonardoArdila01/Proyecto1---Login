import "server-only";
import { randomUUID } from "node:crypto";
import { pool } from "./db";
import type {
  TicketCategory,
  TicketFilters,
  TicketPriority,
  TicketStats,
  TicketStatus,
} from "./ticket-types";

export type TicketRecord = {
  id: string;
  organizationId: string;
  code: string;
  title: string;
  description: string | null;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  requesterName: string | null;
  createdById: string;
  createdByName: string;
  assignedToId: string | null;
  assignedToName: string | null;
  dueDate: string | null;
  commentCount: number;
  createdAt: Date;
  updatedAt: Date;
};

export type TicketCommentRecord = {
  id: string;
  ticketId: string;
  authorId: string;
  authorName: string;
  body: string;
  isInternal: boolean;
  createdAt: Date;
};

const TICKET_SELECT = `
  t."id",
  t."organizationId",
  t."code",
  t."title",
  t."description",
  t."category",
  t."priority",
  t."status",
  t."requesterName",
  t."createdById",
  creator."name" AS "createdByName",
  t."assignedToId",
  assignee."name" AS "assignedToName",
  TO_CHAR(t."dueDate", 'YYYY-MM-DD') AS "dueDate",
  COALESCE(c."cnt", 0)::int AS "commentCount",
  t."createdAt",
  t."updatedAt"
`;

const TICKET_JOINS = `
  FROM "ticket" t
  INNER JOIN "user" creator ON creator."id" = t."createdById"
  LEFT JOIN "user" assignee ON assignee."id" = t."assignedToId"
  LEFT JOIN (
    SELECT "ticketId", COUNT(*) AS "cnt"
    FROM "ticket_comment"
    GROUP BY "ticketId"
  ) c ON c."ticketId" = t."id"
`;

function buildVisibilityClause(
  params: unknown[],
  userId: string,
  canReadAll: boolean,
): string | null {
  if (canReadAll) return null;
  params.push(userId);
  const idx = params.length;
  return `(t."assignedToId" = $${idx} OR t."assignedToId" IS NULL OR t."createdById" = $${idx})`;
}

/**
 * Lista los tickets de la organización aplicando visibilidad por rol y filtros parametrizados.
 */
export async function listTicketsByOrg(
  organizationId: string,
  userId: string,
  canReadAll: boolean,
  filters: TicketFilters = {},
): Promise<TicketRecord[]> {
  const params: unknown[] = [organizationId];
  const conditions: string[] = [`t."organizationId" = $1`];

  const visClause = buildVisibilityClause(params, userId, canReadAll);
  if (visClause) conditions.push(visClause);

  if (filters.status && filters.status !== "all") {
    params.push(filters.status);
    conditions.push(`t."status" = $${params.length}`);
  }

  if (filters.priority && filters.priority !== "all") {
    params.push(filters.priority);
    conditions.push(`t."priority" = $${params.length}`);
  }

  if (filters.category && filters.category !== "all") {
    params.push(filters.category);
    conditions.push(`t."category" = $${params.length}`);
  }

  if (filters.scope === "mine") {
    params.push(userId);
    conditions.push(`t."assignedToId" = $${params.length}`);
  } else if (filters.scope === "unassigned") {
    conditions.push(`t."assignedToId" IS NULL`);
  }

  const cleanQuery = filters.query?.trim();
  if (cleanQuery) {
    params.push(`%${cleanQuery}%`);
    const idx = params.length;
    conditions.push(
      `(t."code" ILIKE $${idx} OR t."title" ILIKE $${idx} OR COALESCE(t."description", '') ILIKE $${idx} OR COALESCE(t."requesterName", '') ILIKE $${idx})`,
    );
  }

  const { rows } = await pool.query<TicketRecord>(
    `SELECT ${TICKET_SELECT}
     ${TICKET_JOINS}
     WHERE ${conditions.join(" AND ")}
     ORDER BY
       CASE t."status"
         WHEN 'open' THEN 1
         WHEN 'in_progress' THEN 2
         WHEN 'waiting' THEN 3
         WHEN 'resolved' THEN 4
         ELSE 5
       END,
       CASE t."priority"
         WHEN 'urgent' THEN 1
         WHEN 'high' THEN 2
         WHEN 'medium' THEN 3
         ELSE 4
       END,
       t."dueDate" ASC NULLS LAST,
       t."createdAt" DESC`,
    params,
  );

  return rows;
}

/**
 * Calcula métricas operativas de soporte (abiertos, sin asignar, urgentes, vencidos).
 */
export async function getTicketStatsByOrg(
  organizationId: string,
  userId: string,
  canReadAll: boolean,
): Promise<TicketStats> {
  const params: unknown[] = [organizationId];
  const conditions: string[] = [`t."organizationId" = $1`];
  const visClause = buildVisibilityClause(params, userId, canReadAll);
  if (visClause) conditions.push(visClause);

  const { rows } = await pool.query<TicketStats>(
    `SELECT
       COUNT(*)::int AS "total",
       COUNT(*) FILTER (WHERE t."status" = 'open')::int AS "open",
       COUNT(*) FILTER (WHERE t."status" = 'in_progress')::int AS "inProgress",
       COUNT(*) FILTER (WHERE t."status" = 'waiting')::int AS "waiting",
       COUNT(*) FILTER (WHERE t."assignedToId" IS NULL AND t."status" NOT IN ('resolved', 'closed'))::int AS "unassigned",
       COUNT(*) FILTER (WHERE t."priority" = 'urgent' AND t."status" NOT IN ('resolved', 'closed'))::int AS "urgentOpen",
       COUNT(*) FILTER (WHERE t."dueDate" IS NOT NULL AND t."dueDate" < CURRENT_DATE AND t."status" NOT IN ('resolved', 'closed'))::int AS "overdue"
     FROM "ticket" t
     WHERE ${conditions.join(" AND ")}`,
    params,
  );

  return (
    rows[0] ?? {
      total: 0,
      open: 0,
      inProgress: 0,
      waiting: 0,
      unassigned: 0,
      urgentOpen: 0,
      overdue: 0,
    }
  );
}

/**
 * Obtiene el detalle de un ticket si pertenece a la organización y es visible para el usuario.
 */
export async function getTicketById(
  organizationId: string,
  ticketId: string,
  userId: string,
  canReadAll: boolean,
): Promise<TicketRecord | null> {
  const params: unknown[] = [organizationId, ticketId];
  const conditions: string[] = [`t."organizationId" = $1`, `t."id" = $2`];
  const visClause = buildVisibilityClause(params, userId, canReadAll);
  if (visClause) conditions.push(visClause);

  const { rows } = await pool.query<TicketRecord>(
    `SELECT ${TICKET_SELECT}
     ${TICKET_JOINS}
     WHERE ${conditions.join(" AND ")}
     LIMIT 1`,
    params,
  );
  return rows[0] ?? null;
}

/**
 * Crea un ticket con código secuencial legible (TK-001, TK-002...) por organización.
 */
export async function createTicket(input: {
  organizationId: string;
  createdById: string;
  title: string;
  description: string | null;
  category: TicketCategory;
  priority: TicketPriority;
  requesterName: string | null;
  assignedToId: string | null;
  dueDate: string | null;
}): Promise<TicketRecord> {
  const id = randomUUID();

  // Reintenta hasta 3 veces si dos peticiones concurrentes generan el mismo código secuencial
  for (let attempt = 0; attempt < 3; attempt++) {
    const seqRes = await pool.query<{ nextNum: number }>(
      `SELECT COALESCE(MAX(NULLIF(REGEXP_REPLACE("code", '^TK-', ''), '')::int), 0) + 1 AS "nextNum"
       FROM "ticket"
       WHERE "organizationId" = $1`,
      [input.organizationId],
    );
    const nextNum = seqRes.rows[0]?.nextNum ?? 1;
    const code = `TK-${String(nextNum).padStart(3, "0")}`;

    try {
      await pool.query(
        `INSERT INTO "ticket" (
           "id", "organizationId", "code", "title", "description",
           "category", "priority", "status", "requesterName",
           "createdById", "assignedToId", "dueDate"
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'open', $8, $9, $10, $11)`,
        [
          id,
          input.organizationId,
          code,
          input.title,
          input.description,
          input.category,
          input.priority,
          input.requesterName,
          input.createdById,
          input.assignedToId,
          input.dueDate,
        ],
      );

      const created = await getTicketById(
        input.organizationId,
        id,
        input.createdById,
        true,
      );
      if (created) return created;
      break;
    } catch (err) {
      const pgErr = err as { code?: string };
      if (pgErr.code === "23505" && attempt < 2) {
        continue;
      }
      throw err;
    }
  }

  throw new Error("No se pudo crear el ticket.");
}

export async function updateTicketStatus(
  organizationId: string,
  ticketId: string,
  status: TicketStatus,
): Promise<boolean> {
  const { rowCount } = await pool.query(
    `UPDATE "ticket"
     SET "status" = $3, "updatedAt" = CURRENT_TIMESTAMP
     WHERE "id" = $1 AND "organizationId" = $2`,
    [ticketId, organizationId, status],
  );
  return (rowCount ?? 0) > 0;
}

export async function updateTicketPriority(
  organizationId: string,
  ticketId: string,
  priority: TicketPriority,
): Promise<boolean> {
  const { rowCount } = await pool.query(
    `UPDATE "ticket"
     SET "priority" = $3, "updatedAt" = CURRENT_TIMESTAMP
     WHERE "id" = $1 AND "organizationId" = $2`,
    [ticketId, organizationId, priority],
  );
  return (rowCount ?? 0) > 0;
}

export async function assignTicket(
  organizationId: string,
  ticketId: string,
  assignedToId: string | null,
): Promise<boolean> {
  const { rowCount } = await pool.query(
    `UPDATE "ticket"
     SET
       "assignedToId" = $3,
       "status" = CASE
         WHEN $3 IS NOT NULL AND "status" = 'open' THEN 'in_progress'
         ELSE "status"
       END,
       "updatedAt" = CURRENT_TIMESTAMP
     WHERE "id" = $1 AND "organizationId" = $2`,
    [ticketId, organizationId, assignedToId],
  );
  return (rowCount ?? 0) > 0;
}

export async function deleteTicket(
  organizationId: string,
  ticketId: string,
): Promise<boolean> {
  const { rowCount } = await pool.query(
    `DELETE FROM "ticket"
     WHERE "id" = $1 AND "organizationId" = $2`,
    [ticketId, organizationId],
  );
  return (rowCount ?? 0) > 0;
}

export async function listCommentsByTicket(
  ticketId: string,
  includeInternal: boolean,
): Promise<TicketCommentRecord[]> {
  const { rows } = await pool.query<TicketCommentRecord>(
    `SELECT
       c."id",
       c."ticketId",
       c."authorId",
       u."name" AS "authorName",
       c."body",
       c."isInternal",
       c."createdAt"
     FROM "ticket_comment" c
     INNER JOIN "user" u ON u."id" = c."authorId"
     WHERE c."ticketId" = $1 ${includeInternal ? "" : `AND c."isInternal" = false`}
     ORDER BY c."createdAt" ASC`,
    [ticketId],
  );
  return rows;
}

export async function addTicketComment(input: {
  ticketId: string;
  authorId: string;
  body: string;
  isInternal: boolean;
}): Promise<void> {
  await pool.query(
    `INSERT INTO "ticket_comment" ("id", "ticketId", "authorId", "body", "isInternal")
     VALUES ($1, $2, $3, $4, $5)`,
    [randomUUID(), input.ticketId, input.authorId, input.body, input.isInternal],
  );
  await pool.query(
    `UPDATE "ticket" SET "updatedAt" = CURRENT_TIMESTAMP WHERE "id" = $1`,
    [input.ticketId],
  );
}
