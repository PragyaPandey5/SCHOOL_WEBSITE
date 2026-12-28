import { createClient } from "npm:@supabase/supabase-js@2";

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export function jsonResponse(status: number, payload: Record<string, unknown>): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

export function requiredEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing required function secret: ${name}`);
  return value;
}

export async function verifyTurnstile(token: string): Promise<boolean> {
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      secret: requiredEnv("TURNSTILE_SECRET_KEY"),
      response: token,
    }),
  });
  if (!response.ok) throw new Error("Turnstile verification service is unavailable.");
  const result = (await response.json()) as { success?: boolean };
  return result.success === true;
}

export async function insertSubmission(
  table: "admission_enquiries" | "contact_messages",
  values: Record<string, string | null>,
): Promise<void> {
  const client = createClient(
    requiredEnv("SUPABASE_URL"),
    requiredEnv("SUPABASE_SERVICE_ROLE_KEY"),
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { error } = await client.from(table).insert(values);
  if (error) {
    console.error(`Unable to insert ${table} record.`, error.message);
    throw new Error("Your submission could not be saved. Please try again.");
  }
}

export async function sendSchoolNotification(subject: string, text: string): Promise<boolean> {
  const apiKey = requiredEnv("RESEND_API_KEY");
  const from = requiredEnv("RESEND_FROM_EMAIL");
  const to = Deno.env.get("NOTIFY_EMAIL")?.trim() || "schoolholyfaith686@gmail.com";
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      text,
    }),
  });
  if (!response.ok) {
    console.error("Resend rejected a school enquiry notification.", response.status);
    return false;
  }
  return true;
}

export async function handleOptions(request: Request): Promise<Response | null> {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (request.method !== "POST") {
    return jsonResponse(405, { success: false, error: "Method not allowed." });
  }
  return null;
}
