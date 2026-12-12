import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppNav } from "@/components/app-nav";
import { ProfileForms } from "@/components/profile-forms";
import { getServerSession } from "@/lib/session";

async function ProfileContent() {
  const session = await getServerSession();
  if (!session) {
    redirect("/sign-in");
  }

  const userRole = session.user.role ?? "user";

  return (
    <>
      <AppNav
        active="profile"
        userName={session.user.name}
        userRole={userRole}
      />

      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Mi Perfil y Seguridad
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Gestiona tu nombre y contraseña directamente en PostgreSQL.
        </p>
      </div>

      <ProfileForms
        initialName={session.user.name}
        email={session.user.email}
      />

      <div className="mt-6 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
        <p>
          <span className="font-semibold text-zinc-900 dark:text-zinc-100">
            ID de usuario:
          </span>{" "}
          <code className="font-mono">{session.user.id}</code> ·{" "}
          <span className="font-semibold text-zinc-900 dark:text-zinc-100">
            Rol asignado:
          </span>{" "}
          <code className="font-mono">{userRole}</code> ·{" "}
          <span className="font-semibold text-zinc-900 dark:text-zinc-100">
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
    <main className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-4 py-12 dark:bg-zinc-950">
      <div className="w-full max-w-3xl rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <Suspense
          fallback={
            <div className="py-8 text-center text-sm text-zinc-500">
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
