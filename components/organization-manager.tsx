"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import {
  ORG_ROLE_KEYS,
  ORG_ROLE_META,
  type OrgRoleKey,
} from "@/lib/permissions";
import type {
  OrgInvitationSummary,
  OrgMemberSummary,
} from "@/lib/session";

type OrganizationManagerProps = {
  currentUserId: string;
  organizations: Array<{ id: string; name: string; slug: string }>;
  activeOrganization: {
    id: string;
    name: string;
    slug: string;
    members: OrgMemberSummary[];
    invitations: OrgInvitationSummary[];
  } | null;
  currentMemberRole: OrgRoleKey | null;
};

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function OrganizationManager({
  currentUserId,
  organizations,
  activeOrganization,
  currentMemberRole,
}: OrganizationManagerProps) {
  const router = useRouter();

  const [orgName, setOrgName] = useState("");
  const [orgSlug, setOrgSlug] = useState("");
  const [creatingOrg, setCreatingOrg] = useState(false);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<OrgRoleKey>("technician");
  const [inviting, setInviting] = useState(false);

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const canManageMembers =
    currentMemberRole === "owner" || currentMemberRole === "coordinator";
  const canRemoveMembers = currentMemberRole === "owner";

  async function handleCreateOrg(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatusMsg(null);
    const name = orgName.trim();
    const slug = (orgSlug.trim() || slugify(name)).toLowerCase();

    if (!name || !slug) {
      setStatusMsg({
        type: "error",
        text: "Ingresa un nombre y un identificador (slug) válidos.",
      });
      return;
    }

    setCreatingOrg(true);
    try {
      const { data, error } = await authClient.organization.create({
        name,
        slug,
      });
      if (error) {
        setStatusMsg({
          type: "error",
          text: error.message ?? "No se pudo crear la empresa.",
        });
        return;
      }
      if (data?.id) {
        await authClient.organization.setActive({ organizationId: data.id });
      }
      setOrgName("");
      setOrgSlug("");
      setStatusMsg({
        type: "success",
        text: `Empresa "${name}" creada y activada. Ya puedes crear tickets e invitar técnicos.`,
      });
      router.refresh();
    } catch {
      setStatusMsg({
        type: "error",
        text: "Error inesperado al crear la empresa.",
      });
    } finally {
      setCreatingOrg(false);
    }
  }

  async function handleSwitchOrg(organizationId: string) {
    setStatusMsg(null);
    setBusyKey(`switch-${organizationId}`);
    try {
      const { error } = await authClient.organization.setActive({
        organizationId,
      });
      if (error) {
        setStatusMsg({
          type: "error",
          text: error.message ?? "No se pudo cambiar de empresa.",
        });
        return;
      }
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleInvite(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!activeOrganization) return;
    setStatusMsg(null);
    setInviting(true);

    try {
      const { error } = await authClient.organization.inviteMember({
        email: inviteEmail.trim(),
        role: inviteRole,
        organizationId: activeOrganization.id,
      });
      if (error) {
        setStatusMsg({
          type: "error",
          text: error.message ?? "No se pudo enviar la invitación.",
        });
        return;
      }
      setInviteEmail("");
      setStatusMsg({
        type: "success",
        text: "Invitación creada. Si usas Resend sin dominio propio, también puedes copiar el enlace directo abajo.",
      });
      router.refresh();
    } catch {
      setStatusMsg({
        type: "error",
        text: "Error inesperado al invitar al miembro.",
      });
    } finally {
      setInviting(false);
    }
  }

  async function handleUpdateRole(memberId: string, role: OrgRoleKey) {
    if (!activeOrganization) return;
    setStatusMsg(null);
    setBusyKey(`role-${memberId}`);
    try {
      const { error } = await authClient.organization.updateMemberRole({
        memberId,
        role,
        organizationId: activeOrganization.id,
      });
      if (error) {
        setStatusMsg({
          type: "error",
          text: error.message ?? "No se pudo actualizar el rol.",
        });
        return;
      }
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleRemoveMember(memberId: string) {
    if (!activeOrganization) return;
    setStatusMsg(null);
    setBusyKey(`remove-${memberId}`);
    try {
      const { error } = await authClient.organization.removeMember({
        memberIdOrEmail: memberId,
        organizationId: activeOrganization.id,
      });
      if (error) {
        setStatusMsg({
          type: "error",
          text: error.message ?? "No se pudo retirar al miembro.",
        });
        return;
      }
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleCancelInvitation(invitationId: string) {
    setStatusMsg(null);
    setBusyKey(`cancel-${invitationId}`);
    try {
      const { error } = await authClient.organization.cancelInvitation({
        invitationId,
      });
      if (error) {
        setStatusMsg({
          type: "error",
          text: error.message ?? "No se pudo cancelar la invitación.",
        });
        return;
      }
      router.refresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function handleCopyInviteLink(invitationId: string) {
    const url = `${window.location.origin}/accept-invitation/${invitationId}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(invitationId);
    setTimeout(() => setCopiedId(null), 2000);
  }

  const pendingInvites =
    activeOrganization?.invitations.filter((i) => i.status === "pending") ?? [];

  return (
    <div className="space-y-6">
      {statusMsg && (
        <div
          role="status"
          className={
            statusMsg.type === "error"
              ? "rounded-xl border border-red-200 bg-red-50/90 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
              : "rounded-xl border border-teal-200 bg-teal-50/90 px-4 py-3 text-sm text-teal-800 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-200"
          }
        >
          {statusMsg.text}
        </div>
      )}

      {/* Guía visual de los 4 roles */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ORG_ROLE_KEYS.map((key) => {
          const meta = ORG_ROLE_META[key];
          return (
            <div key={key} className="surface-subtle rounded-xl p-3.5">
              <span
                className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
              >
                {meta.label}
              </span>
              <p className="mt-2 text-xs leading-5 text-slate-600 dark:text-slate-300">
                {meta.summary}
              </p>
            </div>
          );
        })}
      </div>

      {/* Selector de empresas + Crear empresa */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="surface-subtle space-y-3 rounded-xl p-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Mis Empresas ({organizations.length})
          </h2>
          {organizations.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Aún no perteneces a ninguna empresa. Crea tu primera empresa de
              soporte al lado para comenzar a gestionar tickets.
            </p>
          ) : (
            <ul className="space-y-2">
              {organizations.map((org) => {
                const isActive = org.id === activeOrganization?.id;
                return (
                  <li
                    key={org.id}
                    className="flex items-center justify-between rounded-xl border border-stone-200/80 bg-white/80 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900/80"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {org.name}
                      </p>
                      <p className="font-mono text-[11px] text-slate-400">
                        /{org.slug}
                      </p>
                    </div>
                    {isActive ? (
                      <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-medium text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                        Activa
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={busyKey === `switch-${org.id}`}
                        onClick={() => handleSwitchOrg(org.id)}
                        className="cursor-pointer rounded-lg border border-stone-300 px-3 py-1 text-xs font-medium text-slate-700 transition hover:bg-stone-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        {busyKey === `switch-${org.id}`
                          ? "Cambiando..."
                          : "Activar"}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <form
          onSubmit={handleCreateOrg}
          className="surface-subtle space-y-3 rounded-xl p-5"
        >
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Crear nueva empresa
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Quedarás asignado automáticamente como{" "}
            <strong className="text-violet-700 dark:text-violet-300">
              Jefe de Operaciones
            </strong>
            .
          </p>

          <div>
            <label
              htmlFor="org-name"
              className="mb-1 block text-xs font-medium"
            >
              Nombre de la empresa
            </label>
            <input
              id="org-name"
              type="text"
              required
              value={orgName}
              onChange={(e) => {
                setOrgName(e.target.value);
                setOrgSlug(slugify(e.target.value));
              }}
              placeholder="Soporte Técnico Andina"
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-violet-600 dark:border-slate-700 dark:bg-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="org-slug"
              className="mb-1 block text-xs font-medium"
            >
              Identificador único (slug)
            </label>
            <input
              id="org-slug"
              type="text"
              required
              value={orgSlug}
              onChange={(e) => setOrgSlug(slugify(e.target.value))}
              placeholder="soporte-tecnico-andina"
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono text-sm outline-none focus:border-violet-600 dark:border-slate-700 dark:bg-slate-900"
            />
          </div>

          <button
            type="submit"
            disabled={creatingOrg}
            className="btn-primary cursor-pointer rounded-xl px-4 py-2 text-sm font-medium transition disabled:opacity-60"
          >
            {creatingOrg ? "Creando..." : "Crear empresa"}
          </button>
        </form>
      </div>

      {/* Miembros e Invitaciones de la empresa activa */}
      {activeOrganization && (
        <div className="space-y-6">
          <div className="surface-subtle space-y-4 rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Equipo de {activeOrganization.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activeOrganization.members.length} miembro(s) registrados en
                  esta empresa.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-stone-200/80 dark:border-slate-800">
              <table className="w-full text-left text-sm">
                <thead className="bg-stone-100/70 text-xs uppercase text-slate-500 dark:bg-slate-950/70 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Nombre</th>
                    <th className="px-4 py-2.5 font-medium">Correo</th>
                    <th className="px-4 py-2.5 font-medium">Rol en empresa</th>
                    {canManageMembers && (
                      <th className="px-4 py-2.5 text-right font-medium">
                        Acciones
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200/70 dark:divide-slate-800">
                  {activeOrganization.members.map((m) => {
                    const isSelf = m.userId === currentUserId;
                    const meta = ORG_ROLE_META[m.role] ?? ORG_ROLE_META.viewer;
                    return (
                      <tr
                        key={m.id}
                        className="bg-white/80 dark:bg-slate-900/70"
                      >
                        <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                          {m.name}
                          {isSelf && (
                            <span className="ml-2 text-xs text-slate-400">
                              (tú)
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                          {m.email}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                        </td>
                        {canManageMembers && (
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              <select
                                aria-label={`Rol de ${m.name}`}
                                disabled={
                                  isSelf ||
                                  busyKey === `role-${m.id}` ||
                                  (m.role === "owner" &&
                                    currentMemberRole !== "owner")
                                }
                                value={m.role}
                                onChange={(e) =>
                                  handleUpdateRole(
                                    m.id,
                                    e.target.value as OrgRoleKey,
                                  )
                                }
                                className="rounded-lg border border-stone-300 bg-white px-2 py-1 text-xs disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950"
                              >
                                {ORG_ROLE_KEYS.filter(
                                  (r) =>
                                    r !== "owner" ||
                                    currentMemberRole === "owner",
                                ).map((r) => (
                                  <option key={r} value={r}>
                                    {ORG_ROLE_META[r].label}
                                  </option>
                                ))}
                              </select>

                              {canRemoveMembers && !isSelf && (
                                <button
                                  type="button"
                                  disabled={busyKey === `remove-${m.id}`}
                                  onClick={() => handleRemoveMember(m.id)}
                                  className="cursor-pointer rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/40"
                                >
                                  Retirar
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {canManageMembers && (
            <div className="surface-subtle space-y-4 rounded-xl p-5">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Invitar empleado a {activeOrganization.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Envía una invitación por correo (Resend) o comparte el enlace
                  directo de invitación.
                </p>
              </div>

              <form
                onSubmit={handleInvite}
                className="flex flex-wrap items-center gap-3"
              >
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="empleado@empresa.com"
                  className="min-w-[220px] flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-violet-600 dark:border-slate-700 dark:bg-slate-900"
                />
                <select
                  aria-label="Rol para el invitado"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as OrgRoleKey)}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="coordinator">Coordinador</option>
                  <option value="technician">Técnico</option>
                  <option value="viewer">Auditor / Lectura</option>
                  <option value="requester">Cliente / Solicitante</option>
                  {currentMemberRole === "owner" && (
                    <option value="owner">Jefe de Operaciones</option>
                  )}
                </select>
                <button
                  type="submit"
                  disabled={inviting}
                  className="btn-primary cursor-pointer rounded-xl px-4 py-2 text-sm font-medium transition disabled:opacity-60"
                >
                  {inviting ? "Invitando..." : "Enviar invitación"}
                </button>
              </form>

              {pendingInvites.length > 0 && (
                <div className="space-y-2 pt-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Invitaciones pendientes ({pendingInvites.length})
                  </p>
                  <ul className="space-y-2">
                    {pendingInvites.map((inv) => (
                      <li
                        key={inv.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200/80 bg-white/80 px-3.5 py-2.5 text-sm dark:border-slate-800 dark:bg-slate-900/70"
                      >
                        <div>
                          <span className="font-medium text-slate-900 dark:text-slate-100">
                            {inv.email}
                          </span>{" "}
                          <span className="text-xs text-slate-500">
                            ·{" "}
                            {ORG_ROLE_META[inv.role as OrgRoleKey]?.label ??
                              inv.role}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopyInviteLink(inv.id)}
                            className="cursor-pointer rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-stone-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            {copiedId === inv.id
                              ? "¡Enlace copiado!"
                              : "Copiar enlace"}
                          </button>
                          <button
                            type="button"
                            disabled={busyKey === `cancel-${inv.id}`}
                            onClick={() => handleCancelInvitation(inv.id)}
                            className="cursor-pointer rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/40"
                          >
                            Cancelar
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
