import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PageHero } from "@/components/PageHero";
import { GalleryCarousel } from "@/components/GalleryCarousel";
import { useSiteImage, useWebsiteContent } from "@/lib/publicSiteContent";
import { ManagedPhoto } from "@/components/ManagedPhoto";
import { createSeoHead } from "@/lib/seo";

export const Route = createFileRoute("/infrastructure")({
  head: () =>
    createSeoHead(
      "Facilities | Holy Faith School Champawat",
      "Learn about classrooms, learning spaces, sports facilities and campus amenities at Holy Faith School in Madli, Champawat, Uttarakhand, India.",
      "/infrastructure",
    ),
  component: InfrastructurePage,
});

const facilities = [
  {
    icon: "⚗️",
    title: "Well-Equipped Science Laboratory",
    body: "Practical learning and experimental work under expert supervision. Hands-on experience strengthens conceptual understanding and analytical skills.",
    image: "science_laboratory",
  },
  {
    icon: "⚽",
    title: "Sports & Playground",
    body: "A spacious playground that supports various outdoor sports and physical activities. We promote fitness, discipline and teamwork alongside academics.",
    image: "sports_playground",
  },
  {
    icon: "🚌",
    title: "Safe & Reliable Transport",
    body: "Organised and secure transport covering major areas of the city. Student safety and punctuality remain our highest priorities.",
    image: null,
  },
  {
    icon: "💧",
    title: "Safe Drinking Water",
    body: "Clean, purified drinking water is available across the campus to maintain hygiene and student well-being.",
    image: null,
  },
  {
    icon: "🚻",
    title: "Hygienic Sanitation",
    body: "Separate, well-maintained washrooms for boys and girls ensure privacy, hygiene and comfort throughout the school day.",
    image: null,
  },
  {
    icon: "📷",
    title: "Campus Safety & CCTV",
    body: "The entire campus is monitored through CCTV surveillance to ensure a secure and disciplined environment for learning.",
    image: "infrastructure_hero",
  },
  {
    icon: "📚",
    title: "School Library",
    body: "A welcoming reading space that supports curiosity, literacy and independent learning.",
    image: "school_library",
  },
];

function InfrastructurePage() {
  const heroImage = useSiteImage("infrastructure_hero", "");
  const infrastructureDescription = useWebsiteContent(
    "infrastructure_description",
    "At Holy Faith School, Champawat, we are committed to providing a safe, well-equipped and student-friendly campus that supports academic excellence and overall development.",
  );
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <PageHero
        eyebrow="Infrastructure & facilities"
        title="A safe, well-equipped campus built around the student."
        subtitle={infrastructureDescription}
        backgroundImage={heroImage || undefined}
      />
      <section
        className="container-page py-16"
        style={{
          backgroundImage: heroImage ? `url('${heroImage}')` : undefined,
          backgroundSize: heroImage ? "cover" : undefined,
          backgroundPosition: heroImage ? "center" : undefined,
        }}
      >
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {facilities.map((f) => (
            <div
              key={f.title}
              className="rounded-[1.5rem] border border-border/70 bg-white/80 p-7 shadow-[0_16px_46px_-24px_rgba(15,23,42,0.25)] backdrop-blur transition hover:-translate-y-1"
            >
              <FacilityImage slot={f.image} label={f.title} />
              <div className="grid size-12 place-items-center rounded-xl bg-primary/10 text-2xl">
                {f.icon}
              </div>
              <h3 className="mt-5 font-serif text-xl font-semibold">{f.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page pb-16">
        <h2 className="mb-5 font-serif text-2xl font-semibold">Our campus and learning spaces</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <ManagedPhoto slot="school_building" title="School building and campus" />
          <ManagedPhoto slot="classrooms" title="Classrooms" />
          <ManagedPhoto slot="science_laboratory" title="Science laboratory" />
          <ManagedPhoto slot="school_library" title="School library" />
          <ManagedPhoto slot="sports_playground" title="Sports and playground" />
        </div>
      </section>

      <section className="container-page grid gap-6 pb-20 lg:grid-cols-[1.1fr_0.9fr]">
        <GalleryCarousel />
        <div className="rounded-[1.75rem] border border-border/70 bg-gradient-to-br from-slate-950 to-slate-800 p-8 text-white shadow-[0_24px_80px_-30px_rgba(15,23,42,0.8)]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-amber-300">
            Why families love it
          </p>
          <h3 className="mt-3 font-serif text-2xl font-semibold">
            A campus that blends academic rigor with warmth and safety.
          </h3>
          <p className="mt-4 text-sm leading-relaxed text-white/70">
            From science learning spaces to safe outdoor areas, every corner of the campus supports
            growth, focus and confidence.
          </p>
          <div className="mt-8 space-y-3 text-sm text-white/80">
            <div className="rounded-2xl border border-white/10 bg-white/10 p-3">
              Safe transport and monitored campus access
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/10 p-3">
              Modern facilities for academics, sports and arts
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/10 p-3">
              Well-kept spaces for joyful, student-centered learning
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

function FacilityImage({ slot, label }: { slot: string | null; label: string }) {
  const image = useSiteImage(slot ?? "", "");
  return image ? (
    <img
      src={image}
      alt={`${label} — Holy Faith School`}
      onError={(event) => {
        event.currentTarget.style.display = "none";
      }}
      className="mb-4 aspect-[16/9] w-full rounded-lg bg-[#f7f1e5] object-cover"
    />
  ) : (
    <div className="mb-4 grid aspect-[16/9] place-items-center rounded-lg border border-dashed border-[#d7c7b1] bg-[#f7f1e5] text-center text-xs text-[#766453]">
      Authentic {label.toLowerCase()} photo can be added in the owner dashboard
    </div>
  );
}
