import { Suspense } from "react";
import Link from "next/link";
import { getServerSession } from "@/lib/session";

async function AuthActions() {
  const session = await getServerSession();

  if (session) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Sesión activa como{" "}
          <span className="font-medium text-zinc-900 dark:text-zinc-100">
            {session.user.name}
          </span>{" "}
          ({session.user.email})
        </p>
        <Link
          href="/dashboard"
          className="inline-flex items-center justify-center rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          Ir al Dashboard →
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <Link
        href="/sign-in"
        className="inline-flex items-center justify-center rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
      >
        Iniciar sesión
      </Link>
      <Link
        href="/sign-up"
        className="inline-flex items-center justify-center rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-900 transition hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
      >
        Crear cuenta
      </Link>
    </div>
  );
}

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-4 py-12 dark:bg-zinc-950">
      <div className="w-full max-w-xl rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <span className="inline-flex items-center rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
          Next.js 16 + Better Auth + Neon Postgres
        </span>

        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Proyecto1: Sistema de Autenticación
        </h1>

        <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
          Demo paso a paso con registro, inicio de sesión, cookies firmadas{" "}
          <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs dark:bg-zinc-800">
            HttpOnly
          </code>{" "}
          y rutas protegidas en el servidor.
        </p>

        <div className="mt-6 border-t border-zinc-200 pt-6 dark:border-zinc-800">
          <Suspense
            fallback={
              <div className="text-sm text-zinc-500">Comprobando sesión...</div>
            }
          >
            <AuthActions />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
