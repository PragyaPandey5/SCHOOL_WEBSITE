import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PageHero } from "@/components/PageHero";
import { useSiteImage, useWebsiteContent } from "@/lib/publicSiteContent";
import { ManagedPhoto } from "@/components/ManagedPhoto";
import { createSeoHead } from "@/lib/seo";

export const MANAGER_NAME = "Jyotti Pandey";

export const Route = createFileRoute("/about")({
  head: () =>
    createSeoHead(
      "About | Holy Faith School Champawat",
      "Discover Holy Faith School in Madli, Champawat, Uttarakhand: our learning approach, values and community for children from Nursery to Class VIII.",
      "/about",
    ),
  component: AboutPage,
});

function AboutPage() {
  const schoolHistory = useWebsiteContent(
    "about_history",
    "Holy Faith School serves families in Madli, Champawat, with a commitment to learning and the development of every student.",
  );
  const principalMessage = useWebsiteContent(
    "principal_message",
    "Dear students, believe in your abilities, work with discipline and kindness, and never stop learning. Every small step you take with honesty and courage can lead to a bright future.",
  );
  const principalName = useWebsiteContent("principal_name", "Mrs Renu Binwal");
  const schoolMission = useWebsiteContent(
    "school_mission",
    "To provide an education that strengthens academic ability, builds strong moral character, and nurtures curiosity, creativity and confidence.",
  );
  const storyWithManagerName = schoolHistory.replace(
    /Mrs\.\s+(?:Jyoti|Jyotti)\s+Pandey/gi,
    `Mrs. ${MANAGER_NAME}`,
  );
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <PageHero
        eyebrow="About us"
        title="A school with a big vision for every child."
        subtitle="Learn about Holy Faith School's approach to education and the community it serves in Madli, Champawat."
      />

      <section className="container-page grid gap-12 py-20 md:grid-cols-12">
        <div className="prose prose-neutral max-w-none space-y-6 leading-relaxed text-foreground md:col-span-7">
          <h2 className="font-serif text-3xl font-semibold">Our Story</h2>
          <p className="whitespace-pre-line text-muted-foreground">{storyWithManagerName}</p>
          <ManagedPhoto slot="about_school" title="About the school" />

          <h2 className="mt-12 font-serif text-3xl font-semibold">Our Mission</h2>
          <p className="text-muted-foreground">{schoolMission}</p>
        </div>

        <aside className="md:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
            <div className="p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-secondary">
                Manager's Desk
              </p>
              <h3 className="mt-2 font-serif text-xl font-semibold">{MANAGER_NAME}</h3>
              <p className="mt-1 text-sm text-muted-foreground">Manager</p>
              <blockquote className="mt-4 border-l-2 border-primary/40 pl-4 font-serif italic leading-relaxed text-foreground/90">
                Welcome to Holy Faith School. We are committed to a caring school environment where
                discipline, values and respect guide everyday learning. Together, we encourage every
                child's confidence and growth.
              </blockquote>
            </div>
            <div className="border-t border-border p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-secondary">
                Principal's Desk
              </p>
              <div className="mt-2 flex items-center gap-3">
                <div className="grid size-16 shrink-0 place-items-center rounded-full bg-white p-2 ring-2 ring-primary/20">
                  <img
                    src="/images/logo.jpeg"
                    alt="Holy Faith School logo"
                    width={64}
                    height={64}
                    className="h-full w-full object-contain"
                  />
                </div>
                <div>
                  <h3 className="font-serif text-xl font-semibold">{principalName}</h3>
                  <p className="text-sm text-muted-foreground">Principal</p>
                </div>
              </div>
              <blockquote className="mt-4 border-l-2 border-primary/40 pl-4 font-serif italic leading-relaxed text-foreground/90">
                “{principalMessage}”
              </blockquote>
            </div>
          </div>
          <div className="mt-6 rounded-2xl border border-border bg-surface p-5">
            <h3 className="mb-3 font-serif text-lg font-semibold">Our teachers and faculty</h3>
            <ManagedPhoto slot="teachers_faculty" title="Teachers and faculty" />
          </div>
        </aside>
      </section>

      <section className="container-page pb-16">
        <h2 className="font-serif text-2xl font-semibold">School information</h2>
        <dl className="mt-5 grid gap-4 rounded-xl border border-border bg-surface p-6 sm:grid-cols-2">
          <div>
            <dt className="text-sm font-semibold">Year established</dt>
            <dd className="mt-1 text-sm text-muted-foreground">2018</dd>
          </div>
          <div>
            <dt className="text-sm font-semibold">Affiliation board</dt>
            <dd className="mt-1 text-sm text-muted-foreground">CBSE</dd>
          </div>
          <div>
            <dt className="text-sm font-semibold">UDISE code</dt>
            <dd className="mt-1 text-sm text-muted-foreground">UDISE Code: 05100318201</dd>
          </div>
        </dl>
      </section>

      <SiteFooter />
    </div>
  );
}
