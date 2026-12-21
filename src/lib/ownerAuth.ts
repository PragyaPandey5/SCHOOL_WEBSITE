import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const verifyOwnerAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(({ context }) => ({
    userId: context.userId,
    email: typeof context.claims.email === "string" ? context.claims.email : null,
  }));
