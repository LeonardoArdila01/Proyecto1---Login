import { Suspense } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AppNav } from "@/components/app-nav";
import { AdminUsersTable, type AdminUserRow } from "@/components/admin-users-table";
import { auth } from "@/lib/auth";
import { getActiveOrgContext } from "@/lib/session";

async function AdminContent() {
  const ctx = await getActiveOrgContext();
  if (!ctx) {
    redirect("/sign-in");
  }

  const { session, activeOrganization, currentMemberRole } = ctx;
  const userRole = session.user.role ?? "user";

  if (userRole !== "admin") {
    return (
      <>
        <AppNav
          active="admin"
          userName={session.user.name}
          userRole={userRole}
          activeOrgName={activeOrganization?.name}
          activeOrgRole={currentMemberRole}
        />

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 dark:border-amber-900/50 dark:bg-amber-950/30">
          <h1 className="text-lg font-semibold text-amber-900 dark:text-amber-200">
            Acceso restringido (Solo administradores)
          </h1>
          <p className="mt-2 text-sm text-amber-800 dark:text-amber-300">
            Tu usuario tiene el rol <code className="font-mono">{userRole}</code>.
            El servidor verificó tu rol antes de consultar la lista de usuarios y bloqueó el acceso.
          </p>
          <div className="mt-4">
            <Link
              href="/dashboard"
              className="inline-flex rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
            >
              Volver a Mis Tareas
            </Link>
          </div>
        </div>
      </>
    );
  }

  const result = await auth.api.listUsers({
    headers: await headers(),
    query: { limit: 100, sortBy: "createdAt", sortDirection: "desc" },
  });

  const rows: AdminUserRow[] = result.users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role ?? "user",
    banned: Boolean(u.banned),
    emailVerified: Boolean(u.emailVerified),
    createdAt: new Date(u.createdAt).toISOString(),
  }));

  return (
    <>
      <AppNav
        active="admin"
        userName={session.user.name}
        userRole={userRole}
        activeOrgName={activeOrganization?.name}
        activeOrgRole={currentMemberRole}
      />

      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Panel de Administración
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Usuarios registrados en PostgreSQL ({result.total}). Desde aquí puedes
          cambiar roles, suspender cuentas o eliminar usuarios (en cascada).
        </p>
      </div>

      <AdminUsersTable users={rows} currentUserId={session.user.id} />
    </>
  );
}

export default function AdminPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="surface-card w-full max-w-5xl rounded-2xl p-8">
        <Suspense
          fallback={
            <div className="py-8 text-center text-sm text-zinc-500">
              Verificando permisos de administrador...
            </div>
          }
        >
          <AdminContent />
        </Suspense>
      </div>
    </main>
  );
}
