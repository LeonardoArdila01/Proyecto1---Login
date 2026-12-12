import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements } from "better-auth/plugins/organization/access";

export const statement = {
  ...defaultStatements,
  ticket: [
    "create",
    "read_all",
    "assign",
    "update_status",
    "comment",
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
    "assign",
    "update_status",
    "comment",
    "delete",
  ],
});

// 2. Coordinador / Mesa de entrada (clasifica, asigna técnicos e invita miembros)
export const coordinator = ac.newRole({
  organization: [],
  member: ["create", "update"],
  invitation: ["create", "cancel"],
  team: [],
  ac: ["read"],
  ticket: ["create", "read_all", "assign", "update_status", "comment"],
});

// 3. Técnico / Agente (atiende tickets asignados o sin asignar, cambia estado y comenta)
export const technician = ac.newRole({
  organization: [],
  member: [],
  invitation: [],
  team: [],
  ac: ["read"],
  ticket: ["create", "update_status", "comment"],
});

// 4. Supervisor / Solicitante (ve métricas y tickets de la empresa y crea solicitudes)
export const viewer = ac.newRole({
  organization: [],
  member: [],
  invitation: [],
  team: [],
  ac: ["read"],
  ticket: ["create", "read_all"],
});

export const orgRoles = {
  owner,
  coordinator,
  technician,
  viewer,
};

export type OrgRoleKey = keyof typeof orgRoles;

export const ORG_ROLE_KEYS: readonly OrgRoleKey[] = [
  "owner",
  "coordinator",
  "technician",
  "viewer",
] as const;

export const ORG_ROLE_META: Record<
  OrgRoleKey,
  { label: string; summary: string; badgeClass: string }
> = {
  owner: {
    label: "Jefe de Operaciones",
    summary:
      "Control total: empresa, equipo, asignaciones, cierre y eliminación de tickets.",
    badgeClass:
      "bg-violet-100 text-violet-800 border border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/60",
  },
  coordinator: {
    label: "Coordinador",
    summary:
      "Ve todos los tickets, clasifica prioridades, asigna técnicos e invita miembros.",
    badgeClass:
      "bg-teal-100 text-teal-800 border border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/60",
  },
  technician: {
    label: "Técnico",
    summary:
      "Atiende sus tickets asignados y cola libre, actualiza estados y documenta notas.",
    badgeClass:
      "bg-sky-100 text-sky-800 border border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/60",
  },
  viewer: {
    label: "Supervisor / Lectura",
    summary:
      "Consulta tickets y métricas operativas y puede abrir nuevas solicitudes.",
    badgeClass:
      "bg-stone-100 text-stone-700 border border-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:border-stone-700",
  },
};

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
