"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import AdminSidebar from "@/components/admin/AdminSidebar";

export default function AdminPortfolioShell({ children }: { children: React.ReactNode }) {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/auth", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (active) setAuthenticated(response.ok && data.authenticated === true);
      })
      .catch(() => {
        if (active) setAuthenticated(false);
      });
    return () => { active = false; };
  }, []);

  if (authenticated === null) {
    return <div className="flex min-h-screen items-center justify-center bg-ice text-sm text-muted">Checking administrator session…</div>;
  }
  if (!authenticated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ice px-5">
        <div className="max-w-md rounded-3xl border border-line bg-white p-8 text-center shadow-card">
          <h1 className="text-2xl font-extrabold text-navy">Administrator sign-in required</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">Sign in to the existing ELVAVEO admin console to manage portfolio projects.</p>
          <Link href="/admin" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-blue px-6 text-sm font-bold text-white hover:bg-navy">Open Admin Console</Link>
        </div>
      </main>
    );
  }

  async function logout() {
    setLogoutError("");
    try {
      const response = await fetch("/api/admin/auth", { method: "DELETE" });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || "Could not end the administrator session.");
      }
      window.location.assign("/admin");
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : "Could not end the administrator session.");
    }
  }

  return (
    <div className="min-h-screen bg-ice text-navy">
      <AdminSidebar
        currentTab="overview"
        onSelectTab={() => { window.location.assign("/admin"); }}
        unreadInquiriesCount={0}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onLock={() => { void logout(); }}
      />
      <div className="min-h-screen lg:pl-72">
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between border-b border-line bg-white/90 px-4 backdrop-blur-xl sm:px-7">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setMobileOpen(true)} aria-label="Open admin navigation" className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-white text-navy lg:hidden">
              <Menu size={19} aria-hidden="true" />
            </button>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue">Management Portal</p>
              <p className="text-sm font-bold text-navy">Portfolio Management</p>
            </div>
          </div>
          <Link href="/admin" className="inline-flex min-h-11 items-center rounded-full px-3 text-xs font-bold text-muted hover:bg-ice hover:text-blue sm:px-4 sm:text-sm">Admin Console</Link>
        </header>
        {logoutError && <p role="alert" className="mx-4 mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900 sm:mx-7">{logoutError}</p>}
        <main className="p-4 sm:p-7 lg:p-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
