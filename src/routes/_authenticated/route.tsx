import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    let userId: string | null = null;
    try {
      const { data: session, error: sessionError } = await supabase.auth.getSession();
      if (!sessionError && session.session) {
        const { data, error } = await supabase.auth.getUser();
        if (!error) userId = data.user?.id ?? null;
      }
    } catch (error) {
      if (import.meta.env.DEV)
        console.warn("[Admin auth] Unable to read the current session.", error);
    }

    if (!userId) throw redirect({ to: "/auth" });

    try {
      const { data: role, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .in("role", ["admin", "editor"])
        .maybeSingle();
      if (error) {
        if (import.meta.env.DEV)
          console.warn("[Admin auth] Unable to verify the admin role.", error);
        return { isAdmin: false, isEditor: false };
      }
      return { isAdmin: role?.role === "admin", isEditor: role?.role === "editor" };
    } catch (error) {
      if (import.meta.env.DEV) console.warn("[Admin auth] Unable to verify the admin role.", error);
      return { isAdmin: false, isEditor: false };
    }
  },
  component: OwnerDashboardLayout,
});

const navigation = [{ to: "/admin", label: "Dashboard overview" }] as const;

function OwnerDashboardLayout() {
  const navigate = useNavigate();
  const { isAdmin, isEditor } = Route.useRouteContext();
  const lastActivity = useRef(Date.now());

  useEffect(() => {
    const markActivity = () => {
      lastActivity.current = Date.now();
    };
    const events = ["mousedown", "keydown", "scroll", "touchstart"] as const;
    events.forEach((event) => window.addEventListener(event, markActivity, { passive: true }));
    const timeout = window.setInterval(async () => {
      if (Date.now() - lastActivity.current >= 30 * 60 * 1000) {
        await supabase.auth.signOut();
        await navigate({ to: "/auth" });
      }
    }, 60 * 1000);
    return () => {
      events.forEach((event) => window.removeEventListener(event, markActivity));
      window.clearInterval(timeout);
    };
  }, [navigate]);

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error("[Owner dashboard] Sign out failed.", error);
      return;
    }
    await navigate({ to: "/auth" });
  };

  const signOutEverywhere = async () => {
    const { error } = await supabase.auth.signOut({ scope: "global" });
    if (error) {
      console.error("[Owner dashboard] Global sign out failed.", error);
      return;
    }
    await navigate({ to: "/auth" });
  };

  if (!isAdmin && !isEditor) {
    return (
      <main className="grid min-h-screen place-items-center bg-background px-4">
        <section className="max-w-md rounded-xl border border-border bg-surface p-8 text-center">
          <h1 className="font-serif text-2xl font-semibold">Not authorised</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This account does not have permission to access the admin area.
          </p>
          <button
            type="button"
            onClick={() => void signOut()}
            className="mt-6 rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Sign out
          </button>
        </section>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f1e5] lg:flex">
      <aside className="bg-[#59151f] text-[#fff8e9] lg:sticky lg:top-0 lg:h-screen lg:w-72 lg:shrink-0">
        <div className="border-b border-white/15 px-5 py-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-200">
            Holy Faith School
          </p>
          <h1 className="mt-2 font-serif text-2xl font-semibold">Admin dashboard</h1>
          <p className="mt-1 text-xs text-white/65">Website management</p>
        </div>
        <nav aria-label="Owner dashboard" className="grid gap-1 p-3 sm:grid-cols-2 lg:grid-cols-1">
          {navigation.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              hash={"hash" in item ? item.hash : undefined}
              className="rounded-lg px-3 py-2.5 text-sm text-white/85 transition hover:bg-white/10 hover:text-white"
              activeProps={{ className: "bg-white/15 font-semibold text-white" }}
            >
              {item.label}
            </Link>
          ))}
          <button
            type="button"
            onClick={() => void signOut()}
            className="rounded-lg px-3 py-2.5 text-left text-sm text-white/85 transition hover:bg-white/10 hover:text-white sm:col-span-2 lg:col-span-1"
          >
            Log out
          </button>
          <button
            type="button"
            onClick={() => void signOutEverywhere()}
            className="rounded-lg px-3 py-2.5 text-left text-sm text-white/85 transition hover:bg-white/10 hover:text-white sm:col-span-2 lg:col-span-1"
          >
            Sign out everywhere
          </button>
          <Link
            to="/change-password"
            className="rounded-lg px-3 py-2.5 text-sm text-white/85 transition hover:bg-white/10 hover:text-white"
          >
            Change password
          </Link>
          <Link
            to="/mfa"
            className="rounded-lg px-3 py-2.5 text-sm text-white/85 transition hover:bg-white/10 hover:text-white"
          >
            Two-factor authentication
          </Link>
        </nav>
      </aside>
      <div className="min-w-0 flex-1">
        <Outlet />
      </div>
    </div>
  );
}
