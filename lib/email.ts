import "server-only";
import { metric } from "@vercel/functions";
import { Resend } from "resend";

let _resend: Resend | null = null;

function getResendClient(): Resend {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error("RESEND_API_KEY no está configurada en las variables de entorno.");
  }
  if (!_resend) {
    _resend = new Resend(apiKey);
  }
  return _resend;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

type SendAuthEmailParams = {
  to: string;
  subject: string;
  heading: string;
  intro: string;
  ctaLabel: string;
  ctaUrl: string;
  footerNote: string;
};

/**
 * Envía correos transaccionales de autenticación (verificación / restablecimiento) vía Resend.
 */
export async function sendAuthEmail({
  to,
  subject,
  heading,
  intro,
  ctaLabel,
  ctaUrl,
  footerNote,
}: SendAuthEmailParams): Promise<void> {
  const from = process.env.EMAIL_FROM ?? "Proyecto1 <onboarding@resend.dev>";
  const resend = getResendClient();

  const safeHeading = escapeHtml(heading);
  const safeIntro = escapeHtml(intro);
  const safeCtaLabel = escapeHtml(ctaLabel);
  const safeCtaUrl = escapeHtml(ctaUrl);
  const safeFooter = escapeHtml(footerNote);

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 32px 24px; color: #18181b; background-color: #ffffff;">
      <p style="font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: #71717a; margin: 0 0 12px;">
        MesaOps · Proyecto1
      </p>
      <h1 style="font-size: 22px; font-weight: 600; margin: 0 0 12px; color: #09090b;">
        ${safeHeading}
      </h1>
      <p style="font-size: 15px; line-height: 1.6; color: #3f3f46; margin: 0 0 24px;">
        ${safeIntro}
      </p>
      <a href="${safeCtaUrl}" style="display: inline-block; background-color: #18181b; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 600; padding: 12px 22px; border-radius: 8px;">
        ${safeCtaLabel}
      </a>
      <p style="font-size: 12px; line-height: 1.5; color: #71717a; margin: 24px 0 8px;">
        Si el botón no funciona, copia y pega este enlace en tu navegador:
      </p>
      <p style="font-size: 12px; word-break: break-all; color: #52525b; margin: 0 0 24px;">
        ${safeCtaUrl}
      </p>
      <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 24px 0;" />
      <p style="font-size: 12px; color: #71717a; margin: 0;">
        ${safeFooter}
      </p>
    </div>
  `;

  const start = performance.now();
  try {
    const { error } = await resend.emails.send({
      from,
      to,
      subject,
      html,
    });

    metric("email.duration_ms", Math.round(performance.now() - start));

    if (error) {
      metric("email.sent", 1, { outcome: "error" });
      throw new Error(`Error al enviar correo con Resend: ${error.message}`);
    }

    metric("email.sent", 1, { outcome: "success" });
  } catch (err) {
    if (
      !(
        err instanceof Error &&
        err.message.startsWith("Error al enviar correo con Resend:")
      )
    ) {
      metric("email.duration_ms", Math.round(performance.now() - start));
      metric("email.sent", 1, { outcome: "error" });
    }
    throw err;
  }
}
