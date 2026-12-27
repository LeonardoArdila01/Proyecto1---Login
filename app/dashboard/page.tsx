import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppNav } from "@/components/app-nav";
import { TicketsBoard } from "@/components/tickets-board";
import { getTicketVisibilityMode } from "@/lib/permissions";
import { getActiveOrgContext } from "@/lib/session";
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  type TicketCategory,
  type TicketFilters,
  type TicketItem,
  type TicketPriority,
  type TicketScope,
  type TicketStatus,
} from "@/lib/ticket-types";
import { getTicketStatsByOrg, listTicketsByOrg } from "@/lib/tickets";

type SearchParamsPromise = PageProps<"/dashboard">["searchParams"];

function resolveFilterValue<T extends string>(
  raw: string | string[] | undefined,
  allowed: readonly T[],
): "all" | T {
  if (typeof raw !== "string") return "all";
  return allowed.includes(raw as T) ? (raw as T) : "all";
}

function resolveScope(raw: string | string[] | undefined): TicketScope {
  if (raw === "mine" || raw === "unassigned") return raw;
  return "all";
}

async function DashboardContent({
  searchParams,
}: {
  searchParams: SearchParamsPromise;
}) {
  const ctx = await getActiveOrgContext();
  if (!ctx) {
    redirect("/sign-in");
  }

  const { session, activeOrganization, currentMemberRole } = ctx;
  const userRole = session.user.role ?? "user";

  if (!activeOrganization || !currentMemberRole) {
    return (
      <div className="space-y-6">
        <AppNav
          active="dashboard"
          userName={session.user.name}
          userRole={userRole}
        />

        <div className="surface-subtle rounded-2xl p-8 text-center">
          <span className="inline-flex rounded-full border border-violet-200 bg-violet-100/80 px-3 py-1 text-xs font-medium text-violet-800 dark:border-violet-800/60 dark:bg-violet-950/60 dark:text-violet-300">
            Paso inicial de operación
          </span>
          <h1 className="mt-3 text-2xl font-semibold text-slate-900 dark:text-slate-50">
            Crea o únete a una empresa para abrir la Mesa de Tickets
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600 dark:text-slate-300">
            Cada empresa tiene sus propios tickets, flujo de triaje, métricas de
            SLA e invitaciones con roles (Jefe, Coordinador, Técnico, Auditor y
            Cliente).
          </p>
          <div className="mt-6">
            <Link
              href="/organization"
              className="btn-primary inline-flex rounded-xl px-5 py-2.5 text-sm font-medium transition"
            >
              Configurar mi empresa →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const rawParams = await searchParams;
  const filters: Required<TicketFilters> = {
    query: typeof rawParams.q === "string" ? rawParams.q.trim() : "",
    status: resolveFilterValue<TicketStatus>(rawParams.status, TICKET_STATUSES),
    priority: resolveFilterValue<TicketPriority>(
      rawParams.priority,
      TICKET_PRIORITIES,
    ),
    category: resolveFilterValue<TicketCategory>(
      rawParams.category,
      TICKET_CATEGORIES,
    ),
    scope: resolveScope(rawParams.scope),
  };

  const visibilityMode = getTicketVisibilityMode(currentMemberRole);
  const [dbTickets, stats] = await Promise.all([
    listTicketsByOrg(activeOrganization.id, session.user.id, visibilityMode, filters),
    getTicketStatsByOrg(activeOrganization.id, session.user.id, visibilityMode),
  ]);

  const tickets: TicketItem[] = dbTickets.map((t) => ({
    id: t.id,
    organizationId: t.organizationId,
    code: t.code,
    title: t.title,
    description: t.description,
    category: t.category,
    priority: t.priority,
    status: t.status,
    requesterName: t.requesterName,
    createdById: t.createdById,
    createdByName: t.createdByName,
    assignedToId: t.assignedToId,
    assignedToName: t.assignedToName,
    dueDate: t.dueDate,
    commentCount: t.commentCount,
    createdAt: new Date(t.createdAt).toISOString(),
    updatedAt: new Date(t.updatedAt).toISOString(),
  }));

  return (
    <div className="space-y-6">
      <AppNav
        active="dashboard"
        userName={session.user.name}
        userRole={userRole}
        activeOrgName={activeOrganization.name}
        activeOrgRole={currentMemberRole}
      />

      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          Mesa de Soporte · {activeOrganization.name}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Gestión operativa de tickets, prioridades SLA y bitácora técnica por
          rol.
        </p>
      </div>

      <TicketsBoard
        tickets={tickets}
        stats={stats}
        filters={filters}
        members={activeOrganization.members}
        currentUserId={session.user.id}
        memberRole={currentMemberRole}
      />
    </div>
  );
}

export default function DashboardPage({
  searchParams,
}: PageProps<"/dashboard">) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="surface-card w-full max-w-5xl rounded-2xl p-8">
        <Suspense
          fallback={
            <div className="py-8 text-center text-sm text-slate-500">
              Cargando mesa de soporte...
            </div>
          }
        >
          <DashboardContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
