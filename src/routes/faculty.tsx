import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHero } from "@/components/PageHero";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { createSeoHead } from "@/lib/seo";

type StaffMember = Tables<"staff">;

export const Route = createFileRoute("/faculty")({
  head: () =>
    createSeoHead(
      "Faculty | Holy Faith School Champawat",
      "Meet Holy Faith School's faculty in Madli, Champawat, Uttarakhand. Browse teacher profiles, designations and qualifications shared by the school for families.",
      "/faculty",
    ),
  component: FacultyPage,
});

function FacultyPage() {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    supabase
      .from("staff")
      .select("*")
      .eq("is_published", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true })
      .then(({ data, error: queryError }) => {
        if (!active) return;
        if (queryError) {
          if (import.meta.env.DEV)
            console.warn(
              "Unable to load public staff directory; showing the empty state.",
              queryError,
            );
          setError("The faculty directory is temporarily unavailable.");
        } else {
          const categoryRank = (category: string | null) =>
            category === "manager" ? 0 : category === "principal" ? 1 : 2;
          setStaff(
            [...(data ?? [])].sort(
              (a, b) =>
                categoryRank(a.category) - categoryRank(b.category) ||
                (a.sort_order ?? 0) - (b.sort_order ?? 0) ||
                a.name.localeCompare(b.name),
            ),
          );
        }
        setLoading(false);
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (import.meta.env.DEV)
          console.warn("Unable to load public staff directory; showing the empty state.", error);
        setStaff([]);
        setError("The faculty directory is temporarily unavailable.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <PageHero
        eyebrow="Our people"
        title="Teachers and faculty"
        subtitle="Meet the team supporting our students' learning and development."
      />
      <main className="container-page py-16">
        <img
          src="/images/school-photo-04.webp"
          alt="Holy Faith School students gathered outdoors"
          width={1200}
          height={900}
          loading="lazy"
          className="mb-8 aspect-[16/7] w-full rounded-2xl object-cover"
        />
        {error ? (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-4">
            {error}
          </p>
        ) : loading ? (
          <p role="status" className="text-center text-muted-foreground">
            Loading faculty…
          </p>
        ) : staff.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {staff.map((member) => {
              const photoUrl = member.photo_path
                ? supabase.storage.from("school-media").getPublicUrl(member.photo_path).data
                    .publicUrl
                : null;
              const initials = member.name
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part[0])
                .join("")
                .toUpperCase();
              return (
                <article
                  key={member.id}
                  className="overflow-hidden rounded-xl border border-border bg-surface"
                >
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt={`Portrait of ${member.name}, ${member.designation} at Holy Faith School`}
                      width={800}
                      height={1000}
                      loading="lazy"
                      className="aspect-[4/3] w-full object-cover"
                    />
                  ) : (
                    <div
                      role="img"
                      aria-label={`${member.name} initials`}
                      className="grid aspect-[4/3] w-full place-items-center bg-primary/10 font-serif text-4xl font-semibold text-primary"
                    >
                      {initials}
                    </div>
                  )}
                  <div className="p-5">
                    <h2 className="font-serif text-xl font-semibold">{member.name}</h2>
                    <p className="mt-1 text-sm font-medium text-primary">{member.designation}</p>
                    {member.qualification && (
                      <p className="mt-3 text-sm text-muted-foreground">{member.qualification}</p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
            Faculty profiles will appear here after the school publishes them.
          </p>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
