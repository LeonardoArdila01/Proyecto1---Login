import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";
import { getServerSession } from "@/lib/session";

async function DashboardContent() {
  // Verificación real en servidor: consulta la sesión válida (no basta la cookie en proxy.ts).
  const session = await getServerSession();

  if (!session) {
    redirect("/sign-in");
  }

  const expiresAt = new Date(session.session.expiresAt).toLocaleString("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-center dark:border-zinc-800">
        <div>
          <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
            Sesión verificada en servidor
          </span>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Hola, {session.user.name}
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Estás dentro de una ruta protegida (`/dashboard`).
          </p>
        </div>
        <SignOutButton />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Datos del usuario (tabla `user`)
          </h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div>
              <dt className="text-zinc-500 dark:text-zinc-400">ID</dt>
              <dd className="font-mono text-xs text-zinc-900 dark:text-zinc-100">
                {session.user.id}
              </dd>
            </div>
            <div>
              <dt className="text-zinc-500 dark:text-zinc-400">Nombre</dt>
              <dd className="font-medium text-zinc-900 dark:text-zinc-100">
                {session.user.name}
              </dd>
            </div>
            <div>
              <dt className="text-zinc-500 dark:text-zinc-400">Correo</dt>
              <dd className="font-medium text-zinc-900 dark:text-zinc-100">
                {session.user.email}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            Sesión activa (tabla `session`)
          </h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div>
              <dt className="text-zinc-500 dark:text-zinc-400">Session ID</dt>
              <dd className="font-mono text-xs text-zinc-900 dark:text-zinc-100">
                {session.session.id}
              </dd>
            </div>
            <div>
              <dt className="text-zinc-500 dark:text-zinc-400">Expira el</dt>
              <dd className="font-medium text-zinc-900 dark:text-zinc-100">
                {expiresAt}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="flex items-center justify-between pt-2 text-sm">
        <Link
          href="/"
          className="text-zinc-600 underline underline-offset-4 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          ← Ir a la página principal
        </Link>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-4 py-12 dark:bg-zinc-950">
      <div className="w-full max-w-2xl rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <Suspense
          fallback={
            <div className="py-8 text-center text-sm text-zinc-500">
              Verificando sesión en el servidor...
            </div>
          }
        >
          <DashboardContent />
        </Suspense>
      </div>
    </main>
  );
}
