import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getAdminUser, isSupabaseConfigured, supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Staff Login | Holy Faith School Champawat" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AuthPage,
});

function getAuthErrorMessage(error: unknown): string {
  if (import.meta.env.DEV) {
    console.error("[auth] Sign-in or account verification failed", error);
  }

  if (!isSupabaseConfigured) {
    return "Sign in is unavailable because the server is not configured.";
  }

  const message = error instanceof Error ? error.message : "";
  const errorName = error instanceof Error ? error.name : "";
  const errorCode =
    typeof error === "object" && error !== null && "code" in error && typeof error.code === "string"
      ? error.code
      : "";

  if (errorCode === "invalid_credentials" || /invalid login credentials/i.test(message)) {
    return "Sign in failed. Check your email and password and try again.";
  }

  if (
    errorName === "AuthRetryableFetchError" ||
    error instanceof TypeError ||
    /failed to fetch|fetch failed|network error|network request failed|load failed|can't reach|cannot reach/i.test(
      message,
    )
  ) {
    return "Sign in is temporarily unavailable. Please try again.";
  }

  return "Sign in failed. Check your details and try again.";
}

const LOGIN_ATTEMPTS_KEY = "hfs-admin-login-lock";

function loginLock(): { count: number; until: number } {
  try {
    return JSON.parse(localStorage.getItem(LOGIN_ATTEMPTS_KEY) ?? '{"count":0,"until":0}');
  } catch {
    return { count: 0, until: 0 };
  }
}

function saveLoginLock(value: { count: number; until: number }) {
  localStorage.setItem(LOGIN_ATTEMPTS_KEY, JSON.stringify(value));
}

function AuthPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState("");

  useEffect(() => {
    let active = true;
    getAdminUser()
      .then((user) => {
        if (active && user) navigate({ to: "/admin" });
      })
      .catch((authError: unknown) => {
        if (active) setError(getAuthErrorMessage(authError));
      });
    return () => {
      active = false;
    };
  }, [navigate]);

  useEffect(() => {
    const lock = loginLock();
    setLockedUntil(lock.until > Date.now() ? lock.until : 0);
  }, []);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockedUntil > Date.now()) {
      setError("Sign in is temporarily unavailable. Please try again later.");
      return;
    }
    setError(null);
    setLoading(true);

    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) throw signInError;

      const staff = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", (await supabase.auth.getUser()).data.user?.id ?? "")
        .in("role", ["admin", "editor"])
        .limit(1)
        .maybeSingle();
      if (staff.error || !staff.data) {
        await supabase.auth.signOut();
        setError("This account is not authorised for the dashboard.");
        return;
      }

      const aal = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (!aal.error && aal.data?.nextLevel === "aal2" && aal.data?.currentLevel !== "aal2") {
        const factors = await supabase.auth.mfa.listFactors();
        const totp = factors.data?.totp.find((factor) => factor.status === "verified");
        if (totp) {
          setMfaFactorId(totp.id);
          setLoading(false);
          return;
        }
      }

      saveLoginLock({ count: 0, until: 0 });
      navigate({ to: "/admin" });
    } catch (authError) {
      const lock = loginLock();
      const count = lock.until > Date.now() ? lock.count : 0;
      const nextCount = count + 1;
      if (nextCount >= 5) {
        const until = Date.now() + 5 * 60 * 1000;
        saveLoginLock({ count: nextCount, until });
        setLockedUntil(until);
      } else {
        saveLoginLock({ count: nextCount, until: 0 });
      }
      setError("Sign in failed. Check your details and try again.");
    } finally {
      setLoading(false);
    }
  };

  const verifyMfa = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!mfaFactorId) return;
    setLoading(true);
    setError(null);
    const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({
      factorId: mfaFactorId,
      code: mfaCode,
    });
    if (verifyError) {
      setError("Sign in failed. Check your verification code and try again.");
    } else {
      saveLoginLock({ count: 0, until: 0 });
      navigate({ to: "/admin" });
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-background grid place-items-center px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 shadow-sm">
        <Link
          to="/"
          className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground hover:text-foreground"
        >
          ← Back to site
        </Link>
        <h1 className="mt-4 font-serif text-3xl font-semibold">School Staff Login</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Sign in with the school account authorized to manage the website. Access is restricted to
          the designated account.
        </p>

        <form onSubmit={mfaFactorId ? verifyMfa : onSubmit} className="mt-6 space-y-4">
          {mfaFactorId ? (
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em]">
                Authentication code
              </span>
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                value={mfaCode}
                onChange={(event) => setMfaCode(event.target.value)}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              />
            </label>
          ) : (
            <>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-foreground/80">
                  Staff Email
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-foreground/80">
                  Password
                </span>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
            </>
          )}

          {error && (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || (!mfaFactorId && lockedUntil > Date.now())}
            className="w-full rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
          >
            {loading
              ? "Please wait…"
              : mfaFactorId
                ? "Verify and sign in"
                : lockedUntil > Date.now()
                  ? "Sign In temporarily unavailable"
                  : "Sign In"}
          </button>
        </form>

        <p className="mt-4 text-xs text-muted-foreground">
          Dashboard access is assigned by the school owner. Public registration is not available.
        </p>
      </div>
    </div>
  );
}
