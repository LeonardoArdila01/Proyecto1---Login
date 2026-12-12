import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins/admin";
import { pool } from "./db";
import { sendAuthEmail } from "./email";

export const auth = betterAuth({
  database: pool,
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    sendResetPassword: async ({ user, url }) => {
      await sendAuthEmail({
        to: user.email,
        subject: "Restablece tu contraseña en Proyecto1",
        heading: `Hola, ${user.name}`,
        intro:
          "Recibimos una solicitud para restablecer la contraseña de tu cuenta. Haz clic en el botón de abajo para elegir una nueva clave (este enlace expira en 1 hora).",
        ctaLabel: "Restablecer contraseña",
        ctaUrl: url,
        footerNote:
          "Si no solicitaste cambiar tu contraseña, puedes ignorar este correo con seguridad.",
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendAuthEmail({
        to: user.email,
        subject: "Verifica tu correo en Proyecto1",
        heading: `¡Bienvenido, ${user.name}!`,
        intro:
          "Para activar tu cuenta y confirmar que eres dueño de este correo electrónico, haz clic en el botón de abajo (este enlace expira en 1 hora).",
        ctaLabel: "Verificar mi correo",
        ctaUrl: url,
        footerNote:
          "Si no creaste una cuenta en Proyecto1, puedes ignorar este mensaje.",
      });
    },
  },
  session: {
    // Cookie firmada de caché (5 min) para no consultar Postgres en cada lectura de sesión.
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
    },
  },
  plugins: [
    admin({
      defaultRole: "user",
      adminRoles: ["admin"],
    }),
    nextCookies(), // Mantener siempre al final para gestionar cookies desde Server Actions
  ],
});
