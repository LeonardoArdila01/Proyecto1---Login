import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  ActiveSessionsCard,
  type ActiveSessionItem,
} from "@/components/active-sessions-card";
import { AppNav } from "@/components/app-nav";
import { ProfileForms } from "@/components/profile-forms";
import { auth } from "@/lib/auth";
import { getActiveOrgContext } from "@/lib/session";

async function ProfileContent() {
  const ctx = await getActiveOrgContext();
  if (!ctx) {
    redirect("/sign-in");
  }

  const { session, activeOrganization, currentMemberRole } = ctx;
  const userRole = session.user.role ?? "user";

  const rawSessions = await auth.api.listSessions({
    headers: await headers(),
  });

  // Filtramos cualquier token secreto en el servidor antes de pasar props al Client Component
  const activeSessions: ActiveSessionItem[] = rawSessions
    .map((s) => ({
      id: s.id,
      isCurrent: s.id === session.session.id,
      ipAddress: s.ipAddress ?? null,
      userAgent: s.userAgent ?? null,
      createdAt: new Date(s.createdAt).toISOString(),
      expiresAt: new Date(s.expiresAt).toISOString(),
    }))
    .sort((a, b) => {
      if (a.isCurrent !== b.isCurrent) return a.isCurrent ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  return (
    <>
      <AppNav
        active="profile"
        userName={session.user.name}
        userRole={userRole}
        activeOrgName={activeOrganization?.name}
        activeOrgRole={currentMemberRole}
      />

      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          Mi Perfil y Seguridad
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Gestiona tus datos personales, contraseña y dispositivos con sesión
          activa en PostgreSQL.
        </p>
      </div>

      <ProfileForms
        initialName={session.user.name}
        email={session.user.email}
      />

      <ActiveSessionsCard sessions={activeSessions} />

      <div className="surface-subtle mt-6 rounded-xl p-4 text-xs text-slate-600 dark:text-slate-400">
        <p>
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            ID de usuario:
          </span>{" "}
          <code className="font-mono">{session.user.id}</code> ·{" "}
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            Rol global:
          </span>{" "}
          <code className="font-mono">{userRole}</code> ·{" "}
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            Correo:
          </span>{" "}
          {session.user.emailVerified ? "Verificado" : "Pendiente"}
        </p>
      </div>
    </>
  );
}

export default function ProfilePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="surface-card w-full max-w-4xl rounded-2xl p-8">
        <Suspense
          fallback={
            <div className="py-8 text-center text-sm text-slate-500">
              Cargando perfil...
            </div>
          }
        >
          <ProfileContent />
        </Suspense>
      </div>
    </main>
  );
}
