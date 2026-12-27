import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements } from "better-auth/plugins/organization/access";

export const statement = {
  ...defaultStatements,
  ticket: [
    "create",
    "read_all",
    "edit",
    "assign",
    "update_status",
    "comment",
    "internal_note",
    "delete",
  ],
} as const;

export const ac = createAccessControl(statement);

// 1. Jefe de Operaciones / Gerente (control total de la empresa y tickets)
export const owner = ac.newRole({
  organization: ["update", "delete"],
  member: ["create", "update", "delete"],
  invitation: ["create", "cancel"],
  team: ["create", "update", "delete"],
  ac: ["create", "read", "update", "delete"],
  ticket: [
    "create",
    "read_all",
    "edit",
    "assign",
    "update_status",
    "comment",
    "internal_note",
    "delete",
  ],
});

// 2. Coordinador / Mesa de entrada (filtra/edita triaje, prioriza, asigna técnicos e invita)
export const coordinator = ac.newRole({
  organization: [],
  member: ["create", "update"],
  invitation: ["create", "cancel"],
  team: [],
  ac: ["read"],
  ticket: [
    "create",
    "read_all",
    "edit",
    "assign",
    "update_status",
    "comment",
    "internal_note",
  ],
});

// 3. Técnico / Agente (atiende cola aprobada y asignados, cambia estado y comenta)
export const technician = ac.newRole({
  organization: [],
  member: [],
  invitation: [],
  team: [],
  ac: ["read"],
  ticket: ["create", "update_status", "comment", "internal_note"],
});

// 4. Auditor / Lectura (solo lectura global de métricas y casos, sin notas internas)
export const viewer = ac.newRole({
  organization: [],
  member: [],
  invitation: [],
  team: [],
  ac: ["read"],
  ticket: ["read_all"],
});

// 5. Cliente / Solicitante (abre solicitudes que pasan por triaje y ve solo sus tickets)
export const requester = ac.newRole({
  organization: [],
  member: [],
  invitation: [],
  team: [],
  ac: ["read"],
  ticket: ["create", "comment"],
});

export const orgRoles = {
  owner,
  coordinator,
  technician,
  viewer,
  requester,
};

export type OrgRoleKey = keyof typeof orgRoles;

export const ORG_ROLE_KEYS: readonly OrgRoleKey[] = [
  "owner",
  "coordinator",
  "technician",
  "viewer",
  "requester",
] as const;

export const ORG_ROLE_META: Record<
  OrgRoleKey,
  { label: string; summary: string; badgeClass: string }
> = {
  owner: {
    label: "Jefe de Operaciones",
    summary:
      "Control total: empresa, equipo, revisión de triaje, asignaciones y eliminación.",
    badgeClass:
      "bg-violet-100 text-violet-800 border border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/60",
  },
  coordinator: {
    label: "Coordinador",
    summary:
      "Filtra solicitudes de clientes (triaje), edita requerimientos, asigna técnicos e invita.",
    badgeClass:
      "bg-teal-100 text-teal-800 border border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/60",
  },
  technician: {
    label: "Técnico",
    summary:
      "Atiende sus tickets asignados y cola libre aprobada, actualiza estados y documenta notas.",
    badgeClass:
      "bg-sky-100 text-sky-800 border border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/60",
  },
  viewer: {
    label: "Auditor / Lectura",
    summary:
      "Consulta métricas y todos los tickets en modo 100% solo lectura (sin notas internas).",
    badgeClass:
      "bg-stone-100 text-stone-700 border border-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:border-stone-700",
  },
  requester: {
    label: "Cliente / Solicitante",
    summary:
      "Envía solicitudes a revisión del Coordinador y da seguimiento solo a sus propios tickets.",
    badgeClass:
      "bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60",
  },
};

export type TicketVisibilityMode = "all" | "technician" | "own";

export function getTicketVisibilityMode(
  role: string | null | undefined,
): TicketVisibilityMode {
  if (hasTicketPermission(role, "read_all")) return "all";
  if (hasTicketPermission(role, "update_status")) return "technician";
  return "own";
}

export function hasTicketPermission(
  role: string | null | undefined,
  action: (typeof statement.ticket)[number],
): boolean {
  if (!role) return false;
  const roleKeys = role.split(",").map((r) => r.trim()) as OrgRoleKey[];
  return roleKeys.some((key) => {
    const roleDef = orgRoles[key];
    if (!roleDef) return false;
    const allowed = roleDef.statements.ticket as readonly string[] | undefined;
    return Boolean(allowed?.includes(action));
  });
}
