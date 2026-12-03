
import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";

import { AppShell } from "@/components/layout/app-shell";
import { getCurrentUser } from "@/lib/auth/session";

async function AuthenticatedWorkspace({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return <AppShell>{children}</AppShell>;
}

function WorkspaceLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--background)]">
      <div className="text-center">
        <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-[var(--border)] border-t-[var(--accent)]" />

        <p className="text-sm font-medium text-[var(--foreground)]">
          Loading OpsMind workspace...
        </p>

        <p className="mt-2 text-xs text-[var(--muted)]">
          Verifying your session
        </p>
      </div>
    </div>
  );
}

export default function WorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<WorkspaceLoading />}>
      <AuthenticatedWorkspace>
        {children}
      </AuthenticatedWorkspace>
    </Suspense>
  );
}
