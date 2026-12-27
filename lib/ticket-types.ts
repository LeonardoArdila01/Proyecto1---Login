export const TICKET_CATEGORIES = [
  "hardware",
  "software",
  "network",
  "maintenance",
  "other",
] as const;
export type TicketCategory = (typeof TICKET_CATEGORIES)[number];

export const TICKET_PRIORITIES = [
  "low",
  "medium",
  "high",
  "urgent",
] as const;
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

export const TICKET_STATUSES = [
  "triage",
  "open",
  "in_progress",
  "waiting",
  "resolved",
  "closed",
] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export type TicketScope = "all" | "mine" | "unassigned";

export type TicketItem = {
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
  createdAt: string;
  updatedAt: string;
};

export type TicketCommentItem = {
  id: string;
  ticketId: string;
  authorId: string;
  authorName: string;
  body: string;
  isInternal: boolean;
  createdAt: string;
};

export const TICKET_ACTIVITY_ACTIONS = [
  "created",
  "edited",
  "status_changed",
  "priority_changed",
  "assigned",
] as const;
export type TicketActivityAction = (typeof TICKET_ACTIVITY_ACTIONS)[number];

export type TicketActivityItem = {
  id: string;
  ticketId: string;
  actorId: string | null;
  actorName: string;
  action: TicketActivityAction;
  fromValue: string | null;
  toValue: string | null;
  createdAt: string;
};

export type TicketStats = {
  total: number;
  triage: number;
  open: number;
  inProgress: number;
  waiting: number;
  unassigned: number;
  urgentOpen: number;
  overdue: number;
};

export type TicketFilters = {
  query?: string;
  status?: "all" | TicketStatus;
  priority?: "all" | TicketPriority;
  category?: "all" | TicketCategory;
  scope?: TicketScope;
};

export const CATEGORY_LABELS: Record<TicketCategory, string> = {
  hardware: "Hardware",
  software: "Software",
  network: "Redes",
  maintenance: "Mantenimiento",
  other: "Otro",
};

export const PRIORITY_LABELS: Record<TicketPriority, string> = {
  low: "Baja",
  medium: "Media",
  high: "Alta",
  urgent: "Urgente",
};

export const STATUS_LABELS: Record<TicketStatus, string> = {
  triage: "Por revisar",
  open: "Abierto",
  in_progress: "En progreso",
  waiting: "En espera",
  resolved: "Resuelto",
  closed: "Cerrado",
};

export function parseTicketCategory(value: unknown): TicketCategory {
  return TICKET_CATEGORIES.includes(value as TicketCategory)
    ? (value as TicketCategory)
    : "software";
}

export function parseTicketPriority(value: unknown): TicketPriority {
  return TICKET_PRIORITIES.includes(value as TicketPriority)
    ? (value as TicketPriority)
    : "medium";
}

export function parseTicketStatus(value: unknown): TicketStatus {
  return TICKET_STATUSES.includes(value as TicketStatus)
    ? (value as TicketStatus)
    : "open";
}
