import { createFileRoute } from "@tanstack/react-router";
import { useWebsiteContent } from "@/lib/publicSiteContent";
import { PageHero } from "@/components/PageHero";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { createSeoHead } from "@/lib/seo";

export const Route = createFileRoute("/principal-message")({
  head: () =>
    createSeoHead(
      "Principal's Message | Holy Faith School Champawat",
      "Read a message from the principal of Holy Faith School, Champawat, serving Nursery to Class VIII students and families in Madli, Uttarakhand, with care.",
      "/principal-message",
    ),
  component: PrincipalMessagePage,
});

function PrincipalMessagePage() {
  const message = useWebsiteContent(
    "principal_message",
    "Dear students, believe in your abilities, work with discipline and kindness, and never stop learning. Every small step you take with honesty and courage can lead to a bright future.",
  );
  const principalName = useWebsiteContent("principal_name", "Mrs Renu Binwal");

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <PageHero
        eyebrow="A message from our principal"
        title="Learning with purpose, growing with confidence."
        subtitle="A note for students, families and our wider school community."
      />
      <main className="container-page py-16">
        <blockquote className="mx-auto max-w-3xl rounded-2xl border border-border bg-surface p-8 font-serif text-xl leading-relaxed text-foreground">
          “{message}”
          <footer className="mt-6 border-t border-border pt-5 font-sans text-sm">
            <p className="font-semibold">{principalName}</p>
            <p className="mt-1 text-muted-foreground">Principal, Holy Faith School</p>
          </footer>
        </blockquote>
      </main>
      <SiteFooter />
    </div>
  );
}
