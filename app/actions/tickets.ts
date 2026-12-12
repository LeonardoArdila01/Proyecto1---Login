"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hasTicketPermission } from "@/lib/permissions";
import { getActiveOrgContext } from "@/lib/session";
import {
  parseTicketCategory,
  parseTicketPriority,
  parseTicketStatus,
  type TicketPriority,
  type TicketStatus,
} from "@/lib/ticket-types";
import {
  addTicketComment,
  assignTicket,
  createTicket,
  deleteTicket,
  getTicketById,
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
  let assignedToId: string | null = null;
  if (requestedAssignee && hasTicketPermission(role, "assign")) {
    const validMember = org.members.some((m) => m.userId === requestedAssignee);
    if (validMember) assignedToId = requestedAssignee;
  }

  const created = await createTicket({
    organizationId: org.id,
    createdById: user.id,
    title,
    description: description || null,
    category,
    priority,
    requesterName: requesterName || null,
    assignedToId,
    dueDate,
  });

  revalidateTicketRoutes(created.id);
  return { success: `Ticket ${created.code} creado.` };
}

export async function updateTicketStatusAction(
  ticketId: string,
  nextStatus: TicketStatus,
): Promise<{ error?: string }> {
  const { user, org, role } = await requireActiveOrg();
  if (!hasTicketPermission(role, "update_status")) {
    return { error: "Tu rol no tiene permiso para cambiar el estado de tickets." };
  }

  const canReadAll = hasTicketPermission(role, "read_all");
  const ticket = await getTicketById(org.id, ticketId, user.id, canReadAll);
  if (!ticket) {
    return { error: "Ticket no encontrado o fuera de tu acceso." };
  }

  await updateTicketStatus(org.id, ticketId, parseTicketStatus(nextStatus));
  revalidateTicketRoutes(ticketId);
  return {};
}

export async function updateTicketPriorityAction(
  ticketId: string,
  nextPriority: TicketPriority,
): Promise<{ error?: string }> {
  const { org, role } = await requireActiveOrg();
  if (!hasTicketPermission(role, "assign")) {
    return {
      error: "Solo Jefes de Operaciones o Coordinadores pueden cambiar la prioridad.",
    };
  }

  const updated = await updateTicketPriority(
    org.id,
    ticketId,
    parseTicketPriority(nextPriority),
  );
  if (!updated) return { error: "No se encontró el ticket." };

  revalidateTicketRoutes(ticketId);
  return {};
}

export async function assignTicketAction(
  ticketId: string,
  targetUserId: string | null,
): Promise<{ error?: string }> {
  const { user, org, role } = await requireActiveOrg();
  const canAssignAny = hasTicketPermission(role, "assign");
  const canReadAll = hasTicketPermission(role, "read_all");
  const ticket = await getTicketById(org.id, ticketId, user.id, canReadAll);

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

  if (targetUserId) {
    const validMember = org.members.some((m) => m.userId === targetUserId);
    if (!validMember) {
      return { error: "El usuario seleccionado no pertenece a esta empresa." };
    }
  }

  await assignTicket(org.id, ticketId, targetUserId || null);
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
  const isInternal = formData.get("isInternal") === "on";

  if (!ticketId || !body) {
    return { error: "Escribe una nota o comentario antes de enviar." };
  }
  if (body.length > 2000) {
    return { error: "El comentario no puede superar los 2000 caracteres." };
  }

  const canReadAll = hasTicketPermission(role, "read_all");
  const ticket = await getTicketById(org.id, ticketId, user.id, canReadAll);
  if (!ticket) {
    return { error: "Ticket no encontrado o sin acceso." };
  }

  await addTicketComment({
    ticketId,
    authorId: user.id,
    body,
    isInternal,
  });

  revalidateTicketRoutes(ticketId);
  return { success: "Nota agregada a la bitácora." };
}
