import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignUpForm } from "@/components/sign-up-form";
import { getServerSession } from "@/lib/session";

async function RedirectIfAuthenticated() {
  const session = await getServerSession();
  if (session) {
    redirect("/dashboard");
  }
  return null;
}

export default function SignUpPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <Suspense fallback={null}>
        <RedirectIfAuthenticated />
      </Suspense>

      <div className="surface-card w-full max-w-md rounded-2xl p-8">
        <div className="mb-6">
          <Link
            href="/"
            className="text-xs font-medium uppercase tracking-wider text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            ← Volver al inicio
          </Link>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Crear cuenta
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Regístrate para crear tu usuario en PostgreSQL y abrir una sesión.
          </p>
        </div>

        <SignUpForm />
      </div>
    </main>
  );
}
