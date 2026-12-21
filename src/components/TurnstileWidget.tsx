import { useEffect, useRef, useState } from "react";

type TurnstileApi = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      callback: (token: string) => void;
      "expired-callback": () => void;
      "error-callback": () => void;
      theme?: "light" | "dark" | "auto";
    },
  ) => string;
  remove?: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const scriptId = "cloudflare-turnstile-api";
const configuredSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY;
const siteKey = configuredSiteKey || (import.meta.env.DEV ? "1x00000000000000000000AA" : "");

export function TurnstileWidget({ onVerify }: { onVerify: (token: string) => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (!siteKey) {
      onVerify("");
      return;
    }

    let active = true;
    const renderWidget = () => {
      if (!active || !containerRef.current || !window.turnstile || widgetIdRef.current) return;
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        callback: onVerify,
        "expired-callback": () => onVerify(""),
        "error-callback": () => {
          onVerify("");
          setLoadError(true);
        },
        theme: "auto",
      });
    };
    const handleLoadError = () => {
      if (active) setLoadError(true);
    };

    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = scriptId;
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    if (window.turnstile) {
      renderWidget();
    } else {
      script.addEventListener("load", renderWidget);
      script.addEventListener("error", handleLoadError);
    }

    return () => {
      active = false;
      script?.removeEventListener("load", renderWidget);
      script?.removeEventListener("error", handleLoadError);
      if (widgetIdRef.current && window.turnstile?.remove) {
        window.turnstile.remove(widgetIdRef.current);
      }
      widgetIdRef.current = null;
      onVerify("");
    };
  }, [onVerify]);

  if (!siteKey) {
    return (
      <p role="alert" className="text-sm text-destructive">
        Online form verification is not configured. Please call the school office to send your
        enquiry.
      </p>
    );
  }

  return (
    <div>
      <div ref={containerRef} aria-label="Security verification" />
      {loadError && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          Verification could not load. Check your connection or call the school office.
        </p>
      )}
    </div>
  );
}
