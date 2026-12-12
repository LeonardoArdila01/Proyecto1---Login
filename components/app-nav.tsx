import Link from "next/link";
import { ORG_ROLE_META, type OrgRoleKey } from "@/lib/permissions";
import { SignOutButton } from "./sign-out-button";

type AppNavProps = {
  active: "dashboard" | "organization" | "profile" | "admin";
  userName: string;
  userRole: string;
  activeOrgName?: string | null;
  activeOrgRole?: OrgRoleKey | null;
};

export function AppNav({
  active,
  userName,
  userRole,
  activeOrgName,
  activeOrgRole,
}: AppNavProps) {
  const isGlobalAdmin = userRole === "admin";
  const orgRoleMeta = activeOrgRole ? ORG_ROLE_META[activeOrgRole] : null;

  const linkClass = (isActive: boolean) =>
    isActive
      ? "btn-primary rounded-xl px-3.5 py-1.5 text-sm font-medium transition"
      : "rounded-xl px-3.5 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-violet-500/10 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-violet-400/10 dark:hover:text-white";

  return (
    <header className="mb-6 flex flex-col justify-between gap-4 border-b border-stone-200/80 pb-4 sm:flex-row sm:items-center dark:border-slate-800/80">
      <div className="flex flex-wrap items-center gap-1.5">
        <Link href="/dashboard" className={linkClass(active === "dashboard")}>
          Mesa de Tickets
        </Link>
        <Link
          href="/organization"
          className={linkClass(active === "organization")}
        >
          Empresa &amp; Equipo
        </Link>
        <Link href="/profile" className={linkClass(active === "profile")}>
          Mi Perfil
        </Link>
        {isGlobalAdmin && (
          <Link href="/admin" className={linkClass(active === "admin")}>
            Admin Global
          </Link>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div className="text-right text-xs">
          <p className="font-semibold text-slate-900 dark:text-slate-100">
            {userName}
          </p>
          <div className="mt-0.5 flex flex-wrap justify-end gap-1.5">
            {activeOrgName && orgRoleMeta ? (
              <span
                className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${orgRoleMeta.badgeClass}`}
              >
                {activeOrgName} · {orgRoleMeta.label}
              </span>
            ) : (
              <span className="inline-block rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600 dark:bg-slate-800 dark:text-slate-300">
                Sin empresa activa
              </span>
            )}
          </div>
        </div>
        <SignOutButton />
      </div>
    </header>
  );
}
