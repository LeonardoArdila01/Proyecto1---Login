import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthSeasonShell } from "@/components/auth-season-shell";
import { SignInForm } from "@/components/sign-in-form";
import { getServerSession } from "@/lib/session";

async function RedirectIfAuthenticated() {
  const session = await getServerSession();
  if (session) {
    redirect("/dashboard");
  }
  return null;
}

export default function SignInPage() {
  return (
    <AuthSeasonShell
      backHref="/"
      backLabel="← Volver al inicio"
      title="Iniciar sesión"
      subtitle="Ingresa con tu correo y contraseña registrados."
    >
      <Suspense fallback={null}>
        <RedirectIfAuthenticated />
      </Suspense>

      <SignInForm />
    </AuthSeasonShell>
  );
}
