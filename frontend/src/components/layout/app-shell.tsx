
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  Bell,
  ChevronRight,
  Command,
  LayoutDashboard,
  Menu,
  Settings,
  Users,
  LogOut,
  X,
} from "lucide-react";

const navigation = [
  {
    label: "WORKSPACE",
    items: [
      { name: "Overview", href: "/dashboard", icon: LayoutDashboard },
      { name: "Incidents", href: "/incidents", icon: AlertTriangle },
      { name: "Event Explorer", href: "/events", icon: Activity },
    ],
  },
  {
    label: "ADMINISTRATION",
    items: [
      { name: "Team & Access", href: "/team", icon: Users },
      { name: "Settings", href: "/settings", icon: Settings },
    ],
  },
];

function SidebarContent({
  pathname,
  onNavigate,
  onLogout,
  loggingOut,
  logoutError,
}: {
  pathname: string;
  onNavigate?: () => void;
  onLogout: () => void;
  loggingOut: boolean;
  logoutError: string;
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-[76px] items-center gap-3 border-b border-white/10 px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-white">
          <Command size={21} />
        </div>

        <div>
          <h1 className="text-[15px] font-semibold tracking-wide text-[#f5f2eb]">
            OPSMIND
          </h1>
          <p className="text-[10px] tracking-[0.2em] text-[#9ba49a]">
            OPERATIONS INTELLIGENCE
          </p>
        </div>
      </div>

      <div className="flex-1 space-y-8 overflow-y-auto px-4 py-7">
        {navigation.map((group) => (
          <div key={group.label}>
            <p className="mb-3 px-3 text-[10px] font-semibold tracking-[0.18em] text-[#89948a]">
              {group.label}
            </p>

            <nav className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  (item.href !== "/dashboard" &&
                    pathname.startsWith(`${item.href}/`));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    className={`group flex items-center gap-3 rounded-lg px-3 py-3 text-[13px] transition-colors ${active
                      ? "bg-[#3a443b] font-medium text-[#f5f2eb]"
                      : "text-[#b1b9ae] hover:bg-white/[0.06] hover:text-white"
                      }`}
                  >
                    <Icon
                      size={17}
                      strokeWidth={1.8}
                      className={
                        active
                          ? "text-[#d49a79]"
                          : "text-[#9ba49a] group-hover:text-white"
                      }
                    />

                    <span className="flex-1">{item.name}</span>

                    {active && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#d49a79]" />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>
        ))}
      </div>

      <div className="border-t border-white/10 p-5">
        <div className="flex items-center gap-3 rounded-lg bg-white/[0.04] p-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#3b493e] text-[#c5d3c3]">
            <Activity size={16} />
          </div>

          <div>
            <p className="text-xs font-medium text-[#e6e8df]">
              OpsMind Console
            </p>
            <p className="mt-0.5 text-[10px] text-[#9ba49a]">
              Operations workspace
            </p>
          </div>
        </div>
        {logoutError && (
          <p role="alert" className="mt-3 text-xs text-red-300">
            {logoutError}
          </p>
        )}

        <button
          type="button"
          onClick={onLogout}
          disabled={loggingOut}
          className="mt-3 flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-[#b1b9ae] transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-50"
        >
          <LogOut size={17} />
          {loggingOut ? "Signing out..." : "Sign out"}
        </button>

      </div>
    </div>


  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const router = useRouter();

  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  async function handleLogout() {
    setLogoutError("");
    setLoggingOut(true);

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });

      if (!response.ok) {
        throw new Error("Logout failed");
      }

      router.replace("/login");
      router.refresh();
    } catch {
      setLogoutError("Unable to sign out. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  }

  const currentPage =
    navigation.flatMap((group) => group.items).find(
      (item) =>
        pathname === item.href ||
        (item.href !== "/dashboard" &&
          pathname.startsWith(`${item.href}/`))
    )?.name ?? "Workspace";

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[252px] bg-[var(--sidebar)] md:block">
        <SidebarContent
          pathname={pathname}
          onLogout={handleLogout}
          loggingOut={loggingOut}
          logoutError={logoutError} />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            aria-label="Close navigation"
            className="absolute inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />

          <aside className="absolute inset-y-0 left-0 w-[280px] bg-[var(--sidebar)] shadow-2xl">
            <div className="absolute right-3 top-5 z-10">
              <button
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="rounded-lg p-2 text-white hover:bg-white/10"
              >
                <X size={20} />
              </button>
            </div>

            <SidebarContent
              pathname={pathname}
              onNavigate={() => setMobileOpen(false)}
              onLogout={handleLogout}
              loggingOut={loggingOut}
              logoutError={logoutError}
            />
          </aside>
        </div>
      )}

      <div className="min-h-screen md:pl-[252px]">
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-5 md:px-9">
          <div className="flex items-center gap-3">
            <button
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 hover:bg-[var(--surface-secondary)] md:hidden"
            >
              <Menu size={21} />
            </button>

            <div>
              <div className="flex items-center gap-2 text-[10px] font-medium tracking-[0.15em] text-[var(--muted)]">
                <span>OPSMIND</span>
                <ChevronRight size={12} />
                <span className="text-[var(--accent)]">
                  {currentPage.toUpperCase()}
                </span>
              </div>

              <p className="mt-1 text-xs text-[var(--muted)]">
                Operations workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-[11px] tracking-wide text-[var(--muted)] sm:inline">
              MISSION CONTROL
            </span>

            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-secondary)]">
              <Bell size={16} className="text-[var(--muted)]" />
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1600px] p-5 md:p-9">
          {children}
        </main>
      </div>
    </div>
  );
}
