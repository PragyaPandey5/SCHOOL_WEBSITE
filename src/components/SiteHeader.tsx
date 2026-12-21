import { Link } from "@tanstack/react-router";
import { useState } from "react";

const nav = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  { to: "/academics", label: "Academics" },
  { to: "/infrastructure", label: "Infrastructure" },
  { to: "/activities", label: "Activities" },
  { to: "/gallery", label: "Gallery" },
  { to: "/admissions", label: "Admissions" },
  { to: "/contact", label: "Contact" },
] as const;

const moreNav = [
  { to: "/notices", label: "Notices" },
  { to: "/faculty", label: "Faculty" },
  { to: "/fees", label: "Fees" },
  { to: "/principal-message", label: "Principal's message" },
  { to: "/privacy", label: "Privacy policy" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const schoolName = "Holy Faith School";
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <img
            src="/images/logo.jpeg"
            alt="Holy Faith School logo"
            width={36}
            height={36}
            loading="lazy"
            className="h-9 w-9 rounded-full border border-border object-cover"
          />
          <div className="leading-tight">
            <div className="font-serif text-lg font-semibold text-primary">{schoolName}</div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Madli · Champawat
            </div>
          </div>
        </Link>

        <nav className="hidden items-center gap-3 text-xs font-medium text-foreground/80 xl:flex">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: n.to === "/" }}
              activeProps={{ className: "text-primary" }}
              className="hover:text-primary"
            >
              {n.label}
            </Link>
          ))}
          <details className="group relative">
            <summary className="cursor-pointer list-none hover:text-primary">More</summary>
            <div className="absolute right-0 top-full z-50 mt-3 grid min-w-48 gap-1 rounded-lg border border-border bg-background p-2 shadow-lg">
              {moreNav.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="rounded-md px-3 py-2 text-sm hover:bg-surface-2 hover:text-primary"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </details>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            to="/auth"
            className="hidden min-h-11 rounded-md border border-border bg-background px-3 py-2 text-sm font-semibold text-foreground shadow-sm hover:bg-accent md:inline-flex"
          >
            Admin Login
          </Link>
          <Link
            to="/admissions"
            hash="enquiry"
            className="hidden min-h-11 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 md:inline-flex"
          >
            Apply Now
          </Link>
          <button
            type="button"
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={open}
            aria-controls="mobile-primary-navigation"
            onClick={() => setOpen((v) => !v)}
            className="grid size-11 place-items-center rounded-md border border-border xl:hidden"
          >
            <span className="text-lg">{open ? "✕" : "☰"}</span>
          </button>
        </div>
      </div>
      {open && (
        <nav
          id="mobile-primary-navigation"
          className="border-t border-border bg-background xl:hidden"
        >
          <div className="container-page flex flex-col gap-1 py-3">
            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                onClick={() => setOpen(false)}
                className="min-h-11 rounded-md px-3 py-3 text-sm font-medium hover:bg-surface-2"
              >
                {n.label}
              </Link>
            ))}
            {moreNav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                onClick={() => setOpen(false)}
                className="min-h-11 rounded-md px-3 py-3 text-sm font-medium hover:bg-surface-2"
              >
                {n.label}
              </Link>
            ))}
            <Link
              to="/auth"
              onClick={() => setOpen(false)}
              className="min-h-11 rounded-md px-3 py-3 text-sm font-semibold text-primary hover:bg-surface-2"
            >
              Admin Login
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
