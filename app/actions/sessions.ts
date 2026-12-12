"use server";

import { metric } from "@vercel/functions";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

export async function revokeSessionByIdAction(
  sessionId: string,
): Promise<{ error?: string }> {
  const cleanId = sessionId.trim();
  if (!cleanId) {
    return { error: "Identificador de sesión inválido." };
  }

  const hdrs = await headers();
  const current = await auth.api.getSession({ headers: hdrs });
  if (!current) {
    redirect("/sign-in");
  }

  if (cleanId === current.session.id) {
    return {
      error:
        "Para cerrar tu sesión actual utiliza el botón 'Salir' en la barra superior.",
    };
  }

  const allSessions = await auth.api.listSessions({ headers: hdrs });
  const target = allSessions.find((s) => s.id === cleanId);
  if (!target) {
    revalidatePath("/profile");
    return { error: "Esa sesión ya expiró o fue cerrada previamente." };
  }

  await auth.api.revokeSession({
    headers: hdrs,
    body: { token: target.token },
  });

  metric("auth.sessions_revoked", 1, { scope: "single" });
  revalidatePath("/profile");
  return {};
}

export async function revokeOtherSessionsAction(): Promise<{
  error?: string;
}> {
  const hdrs = await headers();
  const current = await auth.api.getSession({ headers: hdrs });
  if (!current) {
    redirect("/sign-in");
  }

  await auth.api.revokeOtherSessions({ headers: hdrs });

  metric("auth.sessions_revoked", 1, { scope: "others" });
  revalidatePath("/profile");
  return {};
}
