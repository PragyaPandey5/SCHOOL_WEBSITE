import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

type Notice = {
  id: string;
  title: string;
  body: string;
};

export function NoticeBoard() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    supabase
      .from("notices")
      .select("id, title, body")
      .eq("is_published", true)
      .order("published_at", { ascending: false })
      .limit(3)
      .then(({ data, error: queryError }) => {
        if (!active) return;
        if (queryError) {
          if (import.meta.env.DEV)
            console.warn("Failed to load published notices; showing the empty state.", queryError);
          setError("School updates are temporarily unavailable.");
          return;
        }
        setNotices(data ?? []);
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (import.meta.env.DEV)
          console.warn("Failed to load published notices; showing the empty state.", error);
        setNotices([]);
        setError("School updates are temporarily unavailable.");
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section
      aria-labelledby="latest-notices-heading"
      className="rounded-[1.5rem] border border-border/70 bg-white/80 p-5 shadow-[0_14px_40px_-20px_rgba(15,23,42,0.24)] backdrop-blur"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
            Latest updates
          </p>
          <h2
            id="latest-notices-heading"
            className="mt-1 font-serif text-xl font-semibold text-foreground"
          >
            School notices
          </h2>
        </div>
        <Link to="/notices" className="text-sm font-semibold text-primary underline">
          All notices
        </Link>
      </div>

      {error ? (
        <p role="status" className="mt-4 text-sm text-muted-foreground">
          {error}
        </p>
      ) : notices.length ? (
        <ul className="mt-4 divide-y divide-border">
          {notices.map((notice) => (
            <li key={notice.id} className="py-4 first:pt-0 last:pb-0">
              <h3 className="font-semibold text-foreground">{notice.title}</h3>
              <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                {notice.body}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-muted-foreground">No notices have been published yet.</p>
      )}
    </section>
  );
}
