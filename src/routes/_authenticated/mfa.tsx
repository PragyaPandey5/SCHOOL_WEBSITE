import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/mfa")({
  component: MfaSetupPage,
});

function MfaSetupPage() {
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [factorId, setFactorId] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startSetup = async () => {
    setError(null);
    setMessage(null);
    const factors = await supabase.auth.mfa.listFactors();
    if (factors.error) {
      setError("Unable to read MFA factors.");
      return;
    }
    const verified = factors.data?.totp.find((factor) => factor.status === "verified");
    if (verified) {
      setMessage("TOTP is already enabled.");
      return;
    }
    const { data, error: enrollError } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "Holy Faith School admin",
    });
    if (enrollError || !data) {
      setError("Unable to start TOTP setup.");
      return;
    }
    setFactorId(data.id);
    setQrCode(data.totp.qr_code);
  };

  const verifySetup = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!factorId) return;
    setError(null);
    const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({
      factorId,
      code,
    });
    if (verifyError) {
      setError("The verification code is incorrect.");
      return;
    }
    setMessage("TOTP authentication is enabled.");
  };

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="font-serif text-3xl font-semibold">Two-factor authentication</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Set up a TOTP authenticator for this admin account.
      </p>
      {message && <p className="mt-4 text-sm text-emerald-700">{message}</p>}
      {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
      {!qrCode && (
        <button
          type="button"
          onClick={() => void startSetup()}
          className="mt-6 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
        >
          Set up authenticator
        </button>
      )}
      {qrCode && (
        <form onSubmit={verifySetup} className="mt-6 space-y-4">
          <img
            alt="TOTP QR code"
            className="h-64 w-64 rounded bg-white p-2"
            src={`data:image/svg+xml;utf8,${encodeURIComponent(qrCode)}`}
          />
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Verification code</span>
            <input
              inputMode="numeric"
              required
              value={code}
              onChange={(event) => setCode(event.target.value)}
              className="w-full rounded-md border border-border px-3 py-2"
            />
          </label>
          <button
            type="submit"
            className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            Verify setup
          </button>
        </form>
      )}
    </main>
  );
}
