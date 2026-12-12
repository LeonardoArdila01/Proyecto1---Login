import { Suspense } from "react";
import Link from "next/link";
import { AcceptInvitationCard } from "@/components/accept-invitation-card";
import { getServerSession } from "@/lib/session";

async function InvitationLoader({
  params,
}: {
  params: PageProps<"/accept-invitation/[id]">["params"];
}) {
  const { id } = await params;
  const session = await getServerSession();

  return (
    <AcceptInvitationCard
      invitationId={id}
      isAuthenticated={Boolean(session)}
      userEmail={session?.user.email ?? null}
    />
  );
}

export default function AcceptInvitationPage({
  params,
}: PageProps<"/accept-invitation/[id]">) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="surface-card w-full max-w-md rounded-2xl p-8">
        <Link
          href="/"
          className="text-xs font-medium uppercase tracking-wider text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
        >
          ← Volver al inicio
        </Link>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          Invitación a Empresa
        </h1>
        <p className="mt-1 mb-6 text-sm text-slate-600 dark:text-slate-400">
          Únete al equipo de Soporte Técnico y Operaciones en MesaOps.
        </p>

        <Suspense
          fallback={
            <div className="py-6 text-center text-sm text-slate-500">
              Cargando invitación...
            </div>
          }
        >
          <InvitationLoader params={params} />
        </Suspense>
      </div>
    </main>
  );
}
