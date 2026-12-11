import Link from "next/link";
import { SignOutButton } from "./sign-out-button";

type AppNavProps = {
  active: "dashboard" | "profile" | "admin";
  userName: string;
  userRole: string;
};

export function AppNav({ active, userName, userRole }: AppNavProps) {
  const isAdmin = userRole === "admin";

  const linkClass = (isActive: boolean) =>
    isActive
      ? "rounded-lg bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
      : "rounded-lg px-3 py-1.5 text-sm font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100";

  return (
    <header className="mb-6 flex flex-col justify-between gap-4 border-b border-zinc-200 pb-4 sm:flex-row sm:items-center dark:border-zinc-800">
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/dashboard" className={linkClass(active === "dashboard")}>
          Mis Tareas
        </Link>
        <Link href="/profile" className={linkClass(active === "profile")}>
          Mi Perfil
        </Link>
        {isAdmin && (
          <Link href="/admin" className={linkClass(active === "admin")}>
            Panel Admin
          </Link>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div className="text-right text-xs">
          <p className="font-medium text-zinc-900 dark:text-zinc-100">
            {userName}
          </p>
          <span
            className={
              isAdmin
                ? "inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                : "inline-block rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            }
          >
            rol: {userRole}
          </span>
        </div>
        <SignOutButton />
      </div>
    </header>
  );
}
