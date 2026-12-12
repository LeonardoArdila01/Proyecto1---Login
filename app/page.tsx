import { Suspense } from "react";
import Link from "next/link";
import { getServerSession } from "@/lib/session";

async function AuthActions() {
  const session = await getServerSession();

  if (session) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Sesión activa como{" "}
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {session.user.name}
          </span>{" "}
          ({session.user.email})
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/dashboard"
            className="btn-primary inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm font-medium transition"
          >
            Ir a Mesa de Tickets →
          </Link>
          <Link
            href="/organization"
            className="inline-flex items-center justify-center rounded-xl border border-stone-300 bg-white/80 px-5 py-2.5 text-sm font-medium text-slate-900 transition hover:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            Empresa &amp; Equipo
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <Link
        href="/sign-in"
        className="btn-primary inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm font-medium transition"
      >
        Iniciar sesión
      </Link>
      <Link
        href="/sign-up"
        className="inline-flex items-center justify-center rounded-xl border border-stone-300 bg-white/80 px-5 py-2.5 text-sm font-medium text-slate-900 transition hover:bg-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
      >
        Crear cuenta
      </Link>
    </div>
  );
}

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="surface-card w-full max-w-xl rounded-2xl p-8">
        <span className="inline-flex items-center rounded-full border border-violet-200 bg-violet-100/80 px-3 py-1 text-xs font-medium text-violet-800 dark:border-violet-800/60 dark:bg-violet-950/60 dark:text-violet-300">
          MesaOps · Soporte Técnico &amp; Operaciones
        </span>

        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          Gestión de Tickets, Órdenes y Equipos
        </h1>

        <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
          Plataforma multi-empresa con verificación de correo, roles de
          operación (Jefe, Coordinador, Técnico y Supervisor), prioridades y
          bitácora en PostgreSQL.
        </p>

        <div className="mt-6 border-t border-stone-200/80 pt-6 dark:border-slate-800">
          <Suspense
            fallback={
              <div className="text-sm text-slate-500">Comprobando sesión...</div>
            }
          >
            <AuthActions />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
