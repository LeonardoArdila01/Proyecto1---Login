import "server-only";
import { headers } from "next/headers";
import { auth } from "./auth";
import { type OrgRoleKey } from "./permissions";

/**
 * Obtiene la sesión actual en el servidor leyendo las cabeceras/cookies de la petición.
 * Debe llamarse dentro de un límite <Suspense> cuando cacheComponents está activo.
 */
export async function getServerSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

export type OrgMemberSummary = {
  id: string;
  userId: string;
  role: OrgRoleKey;
  name: string;
  email: string;
};

export type OrgInvitationSummary = {
  id: string;
  email: string;
  role: string;
  status: string;
  expiresAt: string;
};

export type ActiveOrgContext = {
  session: NonNullable<Awaited<ReturnType<typeof getServerSession>>>;
  organizations: Array<{
    id: string;
    name: string;
    slug: string;
  }>;
  activeOrganization: {
    id: string;
    name: string;
    slug: string;
    members: OrgMemberSummary[];
    invitations: OrgInvitationSummary[];
  } | null;
  currentMemberRole: OrgRoleKey | null;
};

/**
 * Obtiene la sesión + las organizaciones del usuario + la organización activa con sus miembros.
 */
export async function getActiveOrgContext(): Promise<ActiveOrgContext | null> {
  const hdrs = await headers();
  const session = await auth.api.getSession({ headers: hdrs });
  if (!session) return null;

  const orgs = await auth.api.listOrganizations({ headers: hdrs });
  const organizations = orgs.map((o) => ({
    id: o.id,
    name: o.name,
    slug: o.slug,
  }));

  const activeIdFromSession = session.session.activeOrganizationId;
  const targetOrgId =
    organizations.find((o) => o.id === activeIdFromSession)?.id ??
    organizations[0]?.id ??
    null;

  if (!targetOrgId) {
    return {
      session,
      organizations,
      activeOrganization: null,
      currentMemberRole: null,
    };
  }

  const fullOrg = await auth.api.getFullOrganization({
    headers: hdrs,
    query: { organizationId: targetOrgId },
  });

  if (!fullOrg) {
    return {
      session,
      organizations,
      activeOrganization: null,
      currentMemberRole: null,
    };
  }

  const members: OrgMemberSummary[] = fullOrg.members.map((m) => ({
    id: m.id,
    userId: m.userId,
    role: (m.role as OrgRoleKey) || "viewer",
    name: m.user.name,
    email: m.user.email,
  }));

  const invitations: OrgInvitationSummary[] = fullOrg.invitations.map((inv) => ({
    id: inv.id,
    email: inv.email,
    role: inv.role ?? "technician",
    status: inv.status,
    expiresAt: new Date(inv.expiresAt).toISOString(),
  }));

  const currentMember = members.find((m) => m.userId === session.user.id);

  return {
    session,
    organizations,
    activeOrganization: {
      id: fullOrg.id,
      name: fullOrg.name,
      slug: fullOrg.slug,
      members,
      invitations,
    },
    currentMemberRole: currentMember?.role ?? null,
  };
}
