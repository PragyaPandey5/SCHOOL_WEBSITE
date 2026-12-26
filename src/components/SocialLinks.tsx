import { socialLinks } from "@/lib/social";

function InstagramIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
      className="size-5"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-5">
      <path d="M14 8h3V4h-3c-3.3 0-5 2-5 5v3H6v4h3v5h4v-5h3l1-4h-4V9c0-.7.3-1 1-1Z" />
    </svg>
  );
}

export function SocialLinks({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-wrap gap-3 ${className}`}>
      <a
        href={socialLinks.instagram}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Holy Faith School on Instagram (opens in a new tab)"
        className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-sm font-semibold hover:text-primary"
      >
        <InstagramIcon /> Instagram
      </a>
      <a
        href={socialLinks.facebook}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Holy Faith School on Facebook (opens in a new tab)"
        className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-sm font-semibold hover:text-primary"
      >
        <FacebookIcon /> Facebook
      </a>
    </div>
  );
}
