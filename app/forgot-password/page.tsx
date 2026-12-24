import { AuthSeasonShell } from "@/components/auth-season-shell";
import { ForgotPasswordForm } from "@/components/forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <AuthSeasonShell
      backHref="/sign-in"
      backLabel="← Volver al login"
      title="Recuperar contraseña"
      subtitle="Te enviaremos un enlace temporal a tu correo para crear una nueva contraseña."
    >
      <ForgotPasswordForm />
    </AuthSeasonShell>
  );
}
