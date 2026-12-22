import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith("sb_publishable_");
}

function createSupabaseFetch(supabaseKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
    );

    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }

    if (
      isNewSupabaseApiKey(supabaseKey) &&
      headers.get("Authorization") === `Bearer ${supabaseKey}`
    ) {
      headers.delete("Authorization");
    }

    headers.set("apikey", supabaseKey);
    return fetch(input, { ...init, headers });
  };
}

const configuredSupabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const configuredSupabaseKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;

function isValidSupabaseUrl(value: string | undefined): value is string {
  if (!value || value !== value.trim() || /\s/.test(value) || /^["']|["']$/.test(value)) {
    return false;
  }
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

const isValidSupabaseKey =
  Boolean(configuredSupabaseKey) &&
  configuredSupabaseKey === configuredSupabaseKey?.trim() &&
  !/\s/.test(configuredSupabaseKey ?? "") &&
  !/^["']|["']$/.test(configuredSupabaseKey ?? "");

export const isSupabaseConfigured = isValidSupabaseUrl(configuredSupabaseUrl) && isValidSupabaseKey;

const supabaseUrl = isSupabaseConfigured ? configuredSupabaseUrl : "http://127.0.0.1:54321";
const supabaseKey = isSupabaseConfigured ? configuredSupabaseKey : "missing-public-supabase-key";

if (import.meta.env.DEV && typeof window !== "undefined") {
  if (!isSupabaseConfigured) {
    const missingSettings = [];
    if (!isValidSupabaseUrl(configuredSupabaseUrl)) {
      missingSettings.push("VITE_SUPABASE_URL");
    }
    if (!isValidSupabaseKey) {
      missingSettings.push("VITE_SUPABASE_PUBLISHABLE_KEY or VITE_SUPABASE_ANON_KEY");
    }
    console.warn(
      `[supabase] Missing or invalid ${missingSettings.join(" and ")}. Update .env and restart the dev server.`,
    );
  } else {
    const healthUrl = `${supabaseUrl.replace(/\/+$/, "")}/auth/v1/health`;
    void fetch(healthUrl)
      .then((response) => {
        if (!response.ok) {
          console.warn(
            `[supabase] Health check returned HTTP ${response.status}. Verify the project URL and availability.`,
          );
        }
      })
      .catch((error: unknown) => {
        console.warn(
          "[supabase] Health check failed. Verify the project is active and this machine can resolve and reach its URL.",
          error,
        );
      });
  }
}

export const supabase = createClient<Database>(supabaseUrl, supabaseKey, {
  global: {
    fetch: createSupabaseFetch(supabaseKey),
  },
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

export async function getStaffUser() {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  if (!sessionData.session) return null;

  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!data.user) return null;

  const { data: role, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", data.user.id)
    .in("role", ["admin", "editor"])
    .limit(1)
    .maybeSingle();
  if (roleError) throw roleError;
  return role ? { user: data.user, role: role.role } : null;
}

export async function getAdminUser() {
  const staff = await getStaffUser();
  return staff?.role === "admin" ? staff.user : null;
}
