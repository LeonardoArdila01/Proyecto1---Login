import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthSeasonShell } from "@/components/auth-season-shell";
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
    <AuthSeasonShell
      backHref="/"
      backLabel="← Volver al inicio"
      title="Crear cuenta"
      subtitle="Regístrate para crear tu usuario en PostgreSQL y abrir una sesión."
    >
      <Suspense fallback={null}>
        <RedirectIfAuthenticated />
      </Suspense>

      <SignUpForm />
    </AuthSeasonShell>
  );
}
