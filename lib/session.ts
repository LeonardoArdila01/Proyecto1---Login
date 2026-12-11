import "server-only";
import { headers } from "next/headers";
import { auth } from "./auth";

/**
 * Obtiene la sesión actual en el servidor leyendo las cabeceras/cookies de la petición.
 * Debe llamarse dentro de un límite <Suspense> cuando cacheComponents está activo.
 */
export async function getServerSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}
