import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AppNav } from "@/components/app-nav";
import { TicketDetailPanel } from "@/components/ticket-detail-panel";
import { getTicketVisibilityMode, hasTicketPermission } from "@/lib/permissions";
import { getActiveOrgContext } from "@/lib/session";
import type {
  TicketActivityItem,
  TicketCommentItem,
  TicketItem,
} from "@/lib/ticket-types";
import {
  getTicketById,
  listActivitiesByTicket,
  listCommentsByTicket,
} from "@/lib/tickets";

async function TicketDetailLoader({
  params,
}: {
  params: PageProps<"/dashboard/tickets/[id]">["params"];
}) {
  const ctx = await getActiveOrgContext();
  if (!ctx) {
    redirect("/sign-in");
  }

  const { session, activeOrganization, currentMemberRole } = ctx;
  const userRole = session.user.role ?? "user";

  if (!activeOrganization || !currentMemberRole) {
    redirect("/organization");
  }

  const { id } = await params;
  const visibilityMode = getTicketVisibilityMode(currentMemberRole);
  const canSeeInternal = hasTicketPermission(currentMemberRole, "internal_note");

  const dbTicket = await getTicketById(
    activeOrganization.id,
    id,
    session.user.id,
    visibilityMode,
  );

  if (!dbTicket) {
    return (
      <>
        <AppNav
          active="dashboard"
          userName={session.user.name}
          userRole={userRole}
          activeOrgName={activeOrganization.name}
          activeOrgRole={currentMemberRole}
        />
        <div className="surface-subtle rounded-xl p-6 text-center">
          <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Ticket no encontrado o sin acceso
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Es posible que pertenezca a otra empresa o haya sido eliminado.
          </p>
          <Link
            href="/dashboard"
            className="btn-primary mt-4 inline-flex rounded-xl px-4 py-2 text-sm font-medium"
          >
            Volver a Mesa de Tickets
          </Link>
        </div>
      </>
    );
  }

  const [dbComments, dbActivities] = await Promise.all([
    listCommentsByTicket(dbTicket.id, canSeeInternal),
    listActivitiesByTicket(dbTicket.id),
  ]);

  const ticket: TicketItem = {
    id: dbTicket.id,
    organizationId: dbTicket.organizationId,
    code: dbTicket.code,
    title: dbTicket.title,
    description: dbTicket.description,
    category: dbTicket.category,
    priority: dbTicket.priority,
    status: dbTicket.status,
    requesterName: dbTicket.requesterName,
    createdById: dbTicket.createdById,
    createdByName: dbTicket.createdByName,
    assignedToId: dbTicket.assignedToId,
    assignedToName: dbTicket.assignedToName,
    dueDate: dbTicket.dueDate,
    commentCount: dbTicket.commentCount,
    createdAt: new Date(dbTicket.createdAt).toISOString(),
    updatedAt: new Date(dbTicket.updatedAt).toISOString(),
  };

  const comments: TicketCommentItem[] = dbComments.map((c) => ({
    id: c.id,
    ticketId: c.ticketId,
    authorId: c.authorId,
    authorName: c.authorName,
    body: c.body,
    isInternal: c.isInternal,
    createdAt: new Date(c.createdAt).toISOString(),
  }));

  const activities: TicketActivityItem[] = dbActivities.map((a) => ({
    id: a.id,
    ticketId: a.ticketId,
    actorId: a.actorId,
    actorName: a.actorName,
    action: a.action,
    fromValue: a.fromValue,
    toValue: a.toValue,
    createdAt: new Date(a.createdAt).toISOString(),
  }));

  return (
    <>
      <AppNav
        active="dashboard"
        userName={session.user.name}
        userRole={userRole}
        activeOrgName={activeOrganization.name}
        activeOrgRole={currentMemberRole}
      />
      <TicketDetailPanel
        ticket={ticket}
        comments={comments}
        activities={activities}
        members={activeOrganization.members}
        currentUserId={session.user.id}
        memberRole={currentMemberRole}
      />
    </>
  );
}

export default function TicketDetailPage({
  params,
}: PageProps<"/dashboard/tickets/[id]">) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="surface-card w-full max-w-4xl rounded-2xl p-8">
        <Suspense
          fallback={
            <div className="py-8 text-center text-sm text-slate-500">
              Cargando detalle del ticket...
            </div>
          }
        >
          <TicketDetailLoader params={params} />
        </Suspense>
      </div>
    </main>
  );
}
