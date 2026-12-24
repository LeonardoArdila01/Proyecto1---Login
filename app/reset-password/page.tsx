import { Suspense } from "react";
import { AuthSeasonShell } from "@/components/auth-season-shell";
import { ResetPasswordForm } from "@/components/reset-password-form";

export default function ResetPasswordPage() {
  return (
    <AuthSeasonShell
      backHref="/sign-in"
      backLabel="← Volver al login"
      title="Nueva contraseña"
      subtitle="Elige una nueva contraseña segura para tu cuenta."
    >
      <Suspense
        fallback={
          <div className="py-6 text-center text-sm text-zinc-500">
            Validando enlace...
          </div>
        }
      >
        <ResetPasswordForm />
      </Suspense>
    </AuthSeasonShell>
  );
}
