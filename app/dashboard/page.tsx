import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppNav } from "@/components/app-nav";
import { TasksBoard, type TaskItem } from "@/components/tasks-board";
import { getServerSession } from "@/lib/session";
import { listTasksByUser } from "@/lib/tasks";

async function DashboardContent() {
  // Verificación real en servidor: consulta la sesión válida (no basta la cookie en proxy.ts).
  const session = await getServerSession();

  if (!session) {
    redirect("/sign-in");
  }

  const userRole = session.user.role ?? "user";
  const dbTasks = await listTasksByUser(session.user.id);
  const tasks: TaskItem[] = dbTasks.map((t) => ({
    id: t.id,
    title: t.title,
    description: t.description,
    completed: t.completed,
    createdAt: new Date(t.createdAt).toISOString(),
  }));

  const expiresAt = new Date(session.session.expiresAt).toLocaleString("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <div className="space-y-6">
      <AppNav
        active="dashboard"
        userName={session.user.name}
        userRole={userRole}
      />

      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Mis Tareas Privadas
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Cada tarea se guarda en PostgreSQL asociada exclusivamente a tu{" "}
          <code className="font-mono text-xs">userId</code>.
        </p>
      </div>

      <TasksBoard tasks={tasks} />

      <details className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs dark:border-zinc-800 dark:bg-zinc-950">
        <summary className="cursor-pointer font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
          Inspeccionar datos de sesión del Back-End (tablas user y session)
        </summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <p>
              <span className="text-zinc-500">User ID:</span>{" "}
              <code className="font-mono">{session.user.id}</code>
            </p>
            <p>
              <span className="text-zinc-500">Correo:</span> {session.user.email}
            </p>
            <p>
              <span className="text-zinc-500">Rol:</span>{" "}
              <code className="font-mono">{userRole}</code>
            </p>
          </div>
          <div className="space-y-1">
            <p>
              <span className="text-zinc-500">Session ID:</span>{" "}
              <code className="font-mono">{session.session.id}</code>
            </p>
            <p>
              <span className="text-zinc-500">Expira:</span> {expiresAt}
            </p>
          </div>
        </div>
      </details>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-4 py-12 dark:bg-zinc-950">
      <div className="w-full max-w-3xl rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <Suspense
          fallback={
            <div className="py-8 text-center text-sm text-zinc-500">
              Cargando dashboard y tareas...
            </div>
          }
        >
          <DashboardContent />
        </Suspense>
      </div>
    </main>
  );
}
