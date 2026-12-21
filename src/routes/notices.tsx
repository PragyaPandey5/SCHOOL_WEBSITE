import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHero } from "@/components/PageHero";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { createSeoHead } from "@/lib/seo";

type Notice = Tables<"notices">;

export const Route = createFileRoute("/notices")({
  head: () =>
    createSeoHead(
      "Notices | Holy Faith School Champawat",
      "Find current school notices and family updates from Holy Faith School in Madli, Champawat, Uttarakhand. Read published announcements and key school information.",
      "/notices",
    ),
  component: NoticesPage,
});

function NoticesPage() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    supabase
      .from("notices")
      .select("*")
      .eq("is_published", true)
      .order("published_at", { ascending: false })
      .then(({ data, error: queryError }) => {
        if (!active) return;
        if (queryError) {
          if (import.meta.env.DEV)
            console.warn("Unable to load published notices; showing the empty state.", queryError);
          setError("Notices are temporarily unavailable. Please try again later.");
          return;
        }
        setNotices(data ?? []);
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (import.meta.env.DEV)
          console.warn("Unable to load published notices; showing the empty state.", error);
        setNotices([]);
        setError("Notices are temporarily unavailable. Please try again later.");
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <PageHero
        eyebrow="School updates"
        title="Notices and announcements"
        subtitle="The latest updates published by Holy Faith School for families and students."
      />
      <main className="container-page py-16">
        {error ? (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-4">
            {error}
          </p>
        ) : notices.length ? (
          <ol className="grid gap-4">
            {notices.map((notice) => (
              <li key={notice.id} className="rounded-xl border border-border bg-surface p-6">
                <time
                  className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                  dateTime={notice.published_at}
                >
                  {new Date(notice.published_at).toLocaleDateString("en-IN")}
                </time>
                <h2 className="mt-2 font-serif text-2xl font-semibold">{notice.title}</h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                  {notice.body}
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
            No notices have been published yet.
          </p>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
