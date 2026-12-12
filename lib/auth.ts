import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins/admin";
import { organization } from "better-auth/plugins/organization";
import { pool } from "./db";
import { sendAuthEmail } from "./email";
import { ac, ORG_ROLE_META, orgRoles, type OrgRoleKey } from "./permissions";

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
    organization({
      ac,
      roles: orgRoles,
      creatorRole: "owner",
      sendInvitationEmail: async (data) => {
        const baseUrl =
          process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
        const inviteUrl = `${baseUrl}/accept-invitation/${data.id}`;
        const roleLabel =
          ORG_ROLE_META[data.role as OrgRoleKey]?.label ?? data.role;

        try {
          await sendAuthEmail({
            to: data.email,
            subject: `Invitación a ${data.organization.name} — Mesa de Soporte`,
            heading: `Te invitaron a ${data.organization.name}`,
            intro: `${data.inviter.user.name} te invitó a unirte al equipo de soporte técnico con el rol "${roleLabel}". Acepta la invitación para acceder al tablero de tickets.`,
            ctaLabel: "Aceptar invitación",
            ctaUrl: inviteUrl,
            footerNote:
              "Esta invitación expira en 48 horas. Si no esperabas este correo, puedes ignorarlo.",
          });
        } catch (err) {
          // En modo pruebas de Resend sin dominio propio, la invitación queda creada en DB
          // y el administrador puede compartir el enlace directo desde /organization.
          console.warn(
            "[organization] No se pudo enviar el correo de invitación (la invitación sigue activa en DB):",
            err instanceof Error ? err.message : err,
          );
        }
      },
    }),
    nextCookies(), // Mantener siempre al final para gestionar cookies desde Server Actions
  ],
});
