"use server";

import { metric } from "@vercel/functions";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sendAuthEmail } from "@/lib/email";
import { getTicketVisibilityMode, hasTicketPermission } from "@/lib/permissions";
import { getActiveOrgContext } from "@/lib/session";
import {
  parseTicketCategory,
  parseTicketPriority,
  parseTicketStatus,
  PRIORITY_LABELS,
  type TicketCategory,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/ticket-types";
import {
  addTicketComment,
  assignTicket,
  createTicket,
  deleteTicket,
  getTicketById,
  updateTicketDetails,
  updateTicketPriority,
  updateTicketStatus,
} from "@/lib/tickets";

export type TicketActionState = {
  error?: string;
  success?: string;
} | null;

async function requireActiveOrg() {
  const ctx = await getActiveOrgContext();
  if (!ctx) {
    redirect("/sign-in");
  }
  if (!ctx.activeOrganization || !ctx.currentMemberRole) {
    throw new Error("Debes pertenecer a una empresa activa.");
  }
  return {
    user: ctx.session.user,
    org: ctx.activeOrganization,
    role: ctx.currentMemberRole,
  };
}

function normalizeDueDate(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : null;
}

function revalidateTicketRoutes(ticketId?: string) {
  revalidatePath("/dashboard");
  if (ticketId) {
    revalidatePath(`/dashboard/tickets/${ticketId}`);
  }
}

async function notifyTicketAssigned(params: {
  toEmail: string;
  assigneeName: string;
  assignerName: string;
  orgName: string;
  ticketId: string;
  ticketCode: string;
  ticketTitle: string;
  priority: TicketPriority;
}) {
  const baseUrl = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
  const ticketUrl = `${baseUrl}/dashboard/tickets/${params.ticketId}`;
  const priorityLabel = PRIORITY_LABELS[params.priority] ?? params.priority;

  try {
    await sendAuthEmail({
      to: params.toEmail,
      subject: `[${params.ticketCode}] Ticket asignado — ${params.orgName}`,
      heading: `Hola, ${params.assigneeName}`,
      intro: `${params.assignerName} te asignó el ticket ${params.ticketCode} ("${params.ticketTitle}") con prioridad ${priorityLabel} en ${params.orgName}. Ingresa al detalle del caso para registrar avances o notas técnicas.`,
      ctaLabel: `Ver ticket ${params.ticketCode}`,
      ctaUrl: ticketUrl,
      footerNote:
        "Notificación operativa automática de MesaOps. Si no esperabas esta asignación, consulta con el coordinador de tu empresa.",
    });
  } catch (err) {
    // En entorno de pruebas de Resend sin dominio verificado propio, solo se entregan correos
    // al titular de la cuenta Resend; evitamos revertir la asignación ya confirmada en PostgreSQL.
    console.warn(
      "[tickets] No se pudo enviar notificación de asignación por correo (la asignación sigue guardada en DB):",
      err instanceof Error ? err.message : err,
    );
  }
}

export async function createTicketAction(
  _prevState: TicketActionState,
  formData: FormData,
): Promise<TicketActionState> {
  const { user, org, role } = await requireActiveOrg();
  if (!hasTicketPermission(role, "create")) {
    return { error: "Tu rol no tiene permiso para crear tickets." };
  }

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const requesterName = String(formData.get("requesterName") ?? "").trim();
  const category = parseTicketCategory(formData.get("category"));
  const priority = parseTicketPriority(formData.get("priority"));
  const dueDate = normalizeDueDate(String(formData.get("dueDate") ?? ""));
  const requestedAssignee = String(formData.get("assignedToId") ?? "").trim();

  if (!title) {
    return { error: "El asunto del ticket es obligatorio." };
  }
  if (title.length > 140) {
    return { error: "El asunto no puede superar los 140 caracteres." };
  }

  // Solo quien tiene permiso "assign" puede preasignar al crear el ticket
  const assignedMember =
    requestedAssignee && hasTicketPermission(role, "assign")
      ? (org.members.find((m) => m.userId === requestedAssignee) ?? null)
      : null;

  const visibilityMode = getTicketVisibilityMode(role);
  const initialStatus: TicketStatus =
    visibilityMode === "own" ? "triage" : "open";

  const created = await createTicket({
    organizationId: org.id,
    createdById: user.id,
    title,
    description: description || null,
    category,
    priority,
    initialStatus,
    requesterName: requesterName || null,
    assignedToId: assignedMember?.userId ?? null,
    assigneeName: assignedMember?.name ?? null,
    dueDate,
  });

  metric("tickets.created", 1, { priority, category });

  if (assignedMember) {
    await notifyTicketAssigned({
      toEmail: assignedMember.email,
      assigneeName: assignedMember.name,
      assignerName: user.name,
      orgName: org.name,
      ticketId: created.id,
      ticketCode: created.code,
      ticketTitle: created.title,
      priority: created.priority,
    });
  }

  revalidateTicketRoutes(created.id);
  return {
    success:
      initialStatus === "triage"
        ? `Solicitud ${created.code} enviada a revisión (Triaje) del Coordinador.`
        : `Ticket ${created.code} creado.`,
  };
}

export async function updateTicketStatusAction(
  ticketId: string,
  nextStatus: TicketStatus,
): Promise<{ error?: string }> {
  const { user, org, role } = await requireActiveOrg();
  if (!hasTicketPermission(role, "update_status")) {
    return { error: "Tu rol no tiene permiso para cambiar el estado de tickets." };
  }

  const ticket = await getTicketById(
    org.id,
    ticketId,
    user.id,
    getTicketVisibilityMode(role),
  );
  if (!ticket) {
    return { error: "Ticket no encontrado o fuera de tu acceso." };
  }

  const parsedStatus = parseTicketStatus(nextStatus);
  if (parsedStatus === "triage" && !hasTicketPermission(role, "edit")) {
    return {
      error:
        "Solo Jefes de Operaciones o Coordinadores pueden mover un ticket a revisión (Triaje).",
    };
  }
  await updateTicketStatus(org.id, ticketId, parsedStatus, user.id);
  metric("tickets.status_changed", 1, { status: parsedStatus });

  revalidateTicketRoutes(ticketId);
  return {};
}

export async function updateTicketPriorityAction(
  ticketId: string,
  nextPriority: TicketPriority,
): Promise<{ error?: string }> {
  const { user, org, role } = await requireActiveOrg();
  if (!hasTicketPermission(role, "assign")) {
    return {
      error: "Solo Jefes de Operaciones o Coordinadores pueden cambiar la prioridad.",
    };
  }

  const parsedPriority = parseTicketPriority(nextPriority);
  const updated = await updateTicketPriority(
    org.id,
    ticketId,
    parsedPriority,
    user.id,
  );
  if (!updated) return { error: "No se encontró el ticket." };

  metric("tickets.priority_changed", 1, { priority: parsedPriority });
  revalidateTicketRoutes(ticketId);
  return {};
}

export async function updateTicketDetailsAction(
  ticketId: string,
  payload: {
    title: string;
    description: string;
    category: TicketCategory;
    priority: TicketPriority;
    dueDate: string;
  },
): Promise<{ error?: string }> {
  const { user, org, role } = await requireActiveOrg();
  if (!hasTicketPermission(role, "edit")) {
    return {
      error: "Solo Jefes de Operaciones o Coordinadores pueden editar requerimientos.",
    };
  }

  const title = payload.title.trim();
  if (!title) {
    return { error: "El asunto del ticket es obligatorio." };
  }
  if (title.length > 140) {
    return { error: "El asunto no puede superar los 140 caracteres." };
  }

  const updated = await updateTicketDetails({
    organizationId: org.id,
    ticketId,
    actorId: user.id,
    title,
    description: payload.description.trim() || null,
    category: parseTicketCategory(payload.category),
    priority: parseTicketPriority(payload.priority),
    dueDate: normalizeDueDate(payload.dueDate),
  });
  if (!updated) return { error: "No se encontró el ticket." };

  metric("tickets.edited", 1);
  revalidateTicketRoutes(ticketId);
  return {};
}

export async function assignTicketAction(
  ticketId: string,
  targetUserId: string | null,
): Promise<{ error?: string }> {
  const { user, org, role } = await requireActiveOrg();
  const canAssignAny = hasTicketPermission(role, "assign");
  const ticket = await getTicketById(
    org.id,
    ticketId,
    user.id,
    getTicketVisibilityMode(role),
  );

  if (!ticket) {
    return { error: "Ticket no encontrado." };
  }

  // Un técnico puede auto-asignarse un ticket que esté libre en la cola
  const isTechnicianClaiming =
    role === "technician" &&
    ticket.assignedToId === null &&
    targetUserId === user.id;

  if (!canAssignAny && !isTechnicianClaiming) {
    return {
      error: "Tu rol no tiene permiso para asignar este ticket a otros usuarios.",
    };
  }

  const cleanTargetId = targetUserId || null;
  const assignedMember = cleanTargetId
    ? (org.members.find((m) => m.userId === cleanTargetId) ?? null)
    : null;

  if (cleanTargetId && !assignedMember) {
    return { error: "El usuario seleccionado no pertenece a esta empresa." };
  }

  const changedAssignee = (ticket.assignedToId ?? null) !== cleanTargetId;

  await assignTicket(
    org.id,
    ticketId,
    cleanTargetId,
    user.id,
    assignedMember?.name ?? null,
  );

  metric("tickets.assigned", 1, {
    action: cleanTargetId ? "assign" : "unassign",
  });

  if (changedAssignee && assignedMember) {
    await notifyTicketAssigned({
      toEmail: assignedMember.email,
      assigneeName: assignedMember.name,
      assignerName: user.name,
      orgName: org.name,
      ticketId: ticket.id,
      ticketCode: ticket.code,
      ticketTitle: ticket.title,
      priority: ticket.priority,
    });
  }

  revalidateTicketRoutes(ticketId);
  return {};
}

export async function deleteTicketAction(
  ticketId: string,
): Promise<{ error?: string }> {
  const { org, role } = await requireActiveOrg();
  if (!hasTicketPermission(role, "delete")) {
    return {
      error: "Solo el Jefe de Operaciones puede eliminar tickets.",
    };
  }

  const deleted = await deleteTicket(org.id, ticketId);
  if (!deleted) return { error: "No se encontró el ticket." };

  revalidateTicketRoutes();
  return {};
}

export async function addTicketCommentAction(
  _prevState: TicketActionState,
  formData: FormData,
): Promise<TicketActionState> {
  const { user, org, role } = await requireActiveOrg();
  if (!hasTicketPermission(role, "comment")) {
    return { error: "Tu rol no tiene permiso para comentar en tickets." };
  }

  const ticketId = String(formData.get("ticketId") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const isInternal =
    formData.get("isInternal") === "on" &&
    hasTicketPermission(role, "internal_note");

  if (!ticketId || !body) {
    return { error: "Escribe una nota o comentario antes de enviar." };
  }
  if (body.length > 2000) {
    return { error: "El comentario no puede superar los 2000 caracteres." };
  }

  const ticket = await getTicketById(
    org.id,
    ticketId,
    user.id,
    getTicketVisibilityMode(role),
  );
  if (!ticket) {
    return { error: "Ticket no encontrado o sin acceso." };
  }

  await addTicketComment({
    ticketId,
    authorId: user.id,
    body,
    isInternal,
  });

  metric("tickets.comment_added", 1, {
    visibility: isInternal ? "internal" : "public",
  });

  revalidateTicketRoutes(ticketId);
  return { success: "Nota agregada a la bitácora." };
}
