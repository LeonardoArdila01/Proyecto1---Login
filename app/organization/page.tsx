import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppNav } from "@/components/app-nav";
import { OrganizationManager } from "@/components/organization-manager";
import { getActiveOrgContext } from "@/lib/session";

async function OrganizationContent() {
  const ctx = await getActiveOrgContext();
  if (!ctx) {
    redirect("/sign-in");
  }

  return (
    <>
      <AppNav
        active="organization"
        userName={ctx.session.user.name}
        userRole={ctx.session.user.role ?? "user"}
        activeOrgName={ctx.activeOrganization?.name}
        activeOrgRole={ctx.currentMemberRole}
      />

      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          Empresa y Roles del Equipo
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Administra tu espacio de soporte técnico, invita colaboradores y
          asigna sus funciones dentro de la empresa.
        </p>
      </div>

      <OrganizationManager
        currentUserId={ctx.session.user.id}
        organizations={ctx.organizations}
        activeOrganization={ctx.activeOrganization}
        currentMemberRole={ctx.currentMemberRole}
      />
    </>
  );
}

export default function OrganizationPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="surface-card w-full max-w-5xl rounded-2xl p-8">
        <Suspense
          fallback={
            <div className="py-8 text-center text-sm text-slate-500">
              Cargando configuración de empresa...
            </div>
          }
        >
          <OrganizationContent />
        </Suspense>
      </div>
    </main>
  );
}
