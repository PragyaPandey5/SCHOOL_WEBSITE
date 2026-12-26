import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { NoticeBoard } from "@/components/NoticeBoard";
import { getAcademicSession } from "@/lib/utils";
import { useSiteImage, useWebsiteContent } from "@/lib/publicSiteContent";
import { absoluteSiteUrl, createSeoHead } from "@/lib/seo";
import { slideshowPhotos } from "@/data/slideshowPhotos";
import { socialLinks } from "@/lib/social";
import { schoolLocation } from "@/lib/location";

export const Route = createFileRoute("/")({
  head: () => {
    const seo = createSeoHead(
      "Holy Faith School Champawat | Nursery–Class VIII",
      "Holy Faith School in Madli, Champawat offers Nursery to Class VIII education in Uttarakhand. Learn about our school, admissions, academics and campus.",
      "/",
    );
    return {
      ...seo,
    };
  },
  component: HomePage,
});

const highlights = [
  { k: "Nursery–VIII", v: "Classes Offered" },
  { k: "Madli", v: "Location" },
  { k: "9 AM–3 PM", v: "Office Hours" },
  { k: "Mon–Sat", v: "Office Days" },
];

const reasons = [
  {
    title: "Supportive Learning",
    body: "Learning support that encourages students to ask questions, practise skills and grow with confidence.",
  },
  {
    title: "Strong Foundations",
    body: "A balanced curriculum that strengthens fundamentals from the early years onward.",
  },
  {
    title: "Care & Community",
    body: "A respectful school community that values care, responsibility and positive relationships.",
  },
  {
    title: "Values in Action",
    body: "Strong emphasis on character building, ethics and respectful conduct.",
  },
  {
    title: "Holistic Growth",
    body: "Sports, arts, literary and cultural activities woven into school life.",
  },
  {
    title: "Learning Resources",
    body: "Learning experiences that balance classroom study with creativity and participation.",
  },
];

function HomePage() {
  const session = getAcademicSession();
  const schoolName = "Holy Faith School";
  const homeHeading = useWebsiteContent(
    "home_heading",
    "Nurturing young minds in the heart of Champawat.",
  );
  const principalName = useWebsiteContent("principal_name", "Mrs Renu Binwal");
  const principalMessage = useWebsiteContent(
    "principal_message",
    "Dear students, believe in your abilities, work with discipline and kindness, and never stop learning. Every small step you take with honesty and courage can lead to a bright future.",
  );
  const homeIntro = useWebsiteContent(
    "home_intro",
    "Holy Faith School offers education from Nursery to Class VIII in Madli, Champawat. Explore our learning approach, school activities and admissions information.",
  );
  const campusImage = useSiteImage("homepage_campus", "");

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "School",
            name: "Holy Faith School",
            address: {
              "@type": "PostalAddress",
              addressRegion: "Uttarakhand",
              addressCountry: "IN",
              streetAddress: "Madli",
              addressLocality: "Champawat",
            },
            telephone: "+91 85340 17345",
            email: "schoolholyfaith686@gmail.com",
            url: absoluteSiteUrl("/"),
            logo: absoluteSiteUrl("/images/logo.jpeg"),
            image: absoluteSiteUrl("/images/logo.jpeg"),
            openingHoursSpecification: {
              "@type": "OpeningHoursSpecification",
              dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
              opens: "09:00",
              closes: "15:00",
            },
            geo: {
              "@type": "GeoCoordinates",
              latitude: schoolLocation.latitude,
              longitude: schoolLocation.longitude,
            },
            sameAs: [socialLinks.instagram, socialLinks.facebook],
          }),
        }}
      />

      <SchoolPhotoCarousel />

      {/* Hero */}
      <section id="main-content" tabIndex={-1} className="relative border-b border-border/70">
        <img
          src="/images/school-photo-04.webp"
          alt=""
          width={1080}
          height={1352}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
          className="absolute inset-0 h-full w-full object-cover object-[center_35%]"
        />
        <div className="absolute inset-0 bg-white/65" />
        <div className="relative container-page grid items-center gap-12 py-16 md:py-24 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-primary">
              <span className="size-1.5 rounded-full bg-primary" />
              Nursery to Class VIII · Session {session}
            </span>
            <div className="mt-6 space-y-3">
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-primary/80">
                Welcome to
              </p>
              <h1 className="text-balance font-serif text-5xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-6xl lg:text-7xl">
                <span className="block text-primary">{schoolName}</span>
                <span className="mt-3 block text-2xl leading-tight text-foreground sm:text-3xl lg:text-4xl">
                  {homeHeading}
                </span>
              </h1>
            </div>
            <p className="mt-6 max-w-[58ch] text-pretty text-base leading-relaxed text-muted-foreground md:text-lg">
              {homeIntro}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/admissions"
                hash="enquiry"
                className="rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-[0_12px_30px_-12px_rgba(146,64,14,0.75)] transition hover:-translate-y-0.5 hover:bg-primary/90"
              >
                Apply for Admission
              </Link>
              <Link
                to="/about"
                className="rounded-full border border-border bg-white/80 px-5 py-3 text-sm font-semibold text-foreground shadow-sm transition hover:-translate-y-0.5 hover:bg-surface-2"
              >
                Discover the school
              </Link>
            </div>
            <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-border/70 pt-6 md:grid-cols-4">
              {highlights.map((h) => (
                <div
                  key={h.v}
                  className="rounded-2xl border border-border/60 bg-white/70 p-3 shadow-sm"
                >
                  <dt className="font-serif text-2xl font-semibold text-primary">{h.k}</dt>
                  <dd className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    {h.v}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="hidden lg:block lg:justify-self-end">
            <div className="overflow-hidden rounded-[2rem] border border-white/30 bg-white/10 p-3 shadow-[0_24px_90px_-32px_rgba(15,23,42,0.15)] backdrop-blur">
              <div className="overflow-hidden rounded-[1.5rem] border border-border/40 bg-white/20">
                {campusImage ? (
                  <img
                    src={campusImage}
                    alt="Holy Faith School campus view"
                    width={800}
                    height={1000}
                    loading="lazy"
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                    className="aspect-[4/5] h-full w-full object-cover opacity-90"
                  />
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About + Manager */}
      <section className="container-page grid gap-8 py-20 md:grid-cols-12 md:gap-16">
        <div className="md:col-span-7">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">
            About the school
          </p>
          <h2 className="mt-3 max-w-[22ch] text-balance text-3xl font-semibold md:text-4xl">
            A school built on faith, founded in the hills of Champawat.
          </h2>
          <div className="mt-6 space-y-5 text-pretty leading-relaxed text-muted-foreground">
            <p>
              Holy Faith School serves children and families in Madli, Champawat, with a commitment
              to learning, personal growth and a supportive school community.
            </p>
            <p>
              Today, we stand as a growing centre of learning — with modern classrooms, a science
              laboratory, a library, a spacious playground and a deeply committed team of educators
              dedicated to the children of Madli and the surrounding villages.
            </p>
          </div>
          <Link
            to="/about"
            className="mt-8 inline-flex text-sm font-semibold text-primary hover:underline"
          >
            Read our full story →
          </Link>
        </div>

        <aside className="rounded-[1.75rem] border border-border/70 bg-[linear-gradient(135deg,_rgba(255,255,255,1)_0%,_rgba(248,244,232,0.9)_100%)] p-6 shadow-[0_18px_48px_-24px_rgba(15,23,42,0.45)] md:col-span-5">
          <div className="flex items-center gap-4">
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
              <p className="font-serif text-lg font-semibold text-foreground">{principalName}</p>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-secondary">
                Principal
              </p>
            </div>
          </div>
          <blockquote className="mt-6 border-l-2 border-primary/40 pl-4 font-serif text-lg italic leading-relaxed text-foreground/90">
            {principalMessage}
          </blockquote>
        </aside>
      </section>

      <section className="container-page py-8 md:py-10">
        <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <NoticeBoard />
          <div className="rounded-[1.5rem] border border-border/70 bg-gradient-to-br from-primary/10 to-background p-6 shadow-[0_18px_50px_-26px_rgba(15,23,42,0.34)]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-primary">
              School promise
            </p>
            <h3 className="mt-3 font-serif text-2xl font-semibold text-foreground">
              A secure, inspiring environment that helps every child learn with confidence.
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Our academic culture is built on discipline, care and joyful learning — preparing
              students for a bright future.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/infrastructure"
                className="rounded-full border border-border bg-white/80 px-4 py-2 text-sm font-semibold text-foreground hover:bg-white"
              >
                View facilities
              </Link>
              <Link
                to="/contact"
                className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
              >
                Visit the campus
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Why us */}
      <section className="bg-surface-2 py-20">
        <div className="container-page">
          <div className="mb-12 max-w-[44ch]">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">
              Why choose us
            </p>
            <h2 className="mt-3 text-3xl font-semibold md:text-4xl">
              A balanced foundation for every child.
            </h2>
          </div>
          <div className="grid gap-px overflow-hidden rounded-[2rem] border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
            {reasons.map((r) => (
              <div
                key={r.title}
                className="bg-surface p-7 transition duration-300 hover:-translate-y-1 hover:shadow-[0_14px_36px_-22px_rgba(15,23,42,0.4)]"
              >
                <h3 className="font-serif text-xl font-semibold text-foreground">{r.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{r.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA strip */}
      <section className="bg-primary text-primary-foreground">
        <div className="container-page flex flex-col items-start gap-6 py-14 md:flex-row md:items-center md:justify-between">
          <div className="max-w-[48ch]">
            <h2 className="font-serif text-2xl font-semibold md:text-3xl">
              Admissions for Nursery to Class VIII
            </h2>
            <p className="mt-2 text-sm text-primary-foreground/80">
              Read the admission steps or contact the school office in Madli, Champawat.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/admissions"
              className="rounded-md bg-accent px-5 py-3 text-sm font-semibold text-accent-foreground hover:bg-accent/90"
            >
              Start enquiry
            </Link>
            <Link
              to="/contact"
              className="rounded-md border border-primary-foreground/30 px-5 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary-foreground/10"
            >
              Contact office
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

function SchoolPhotoCarousel() {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const touchStart = useRef<number | null>(null);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (paused || reduceMotion || slideshowPhotos.length < 2) return;
    const timer = window.setTimeout(() => {
      setCurrent((index) => (index + 1) % slideshowPhotos.length);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [current, paused, reduceMotion]);

  const show = (index: number) => {
    setCurrent((index + slideshowPhotos.length) % slideshowPhotos.length);
  };

  return (
    <section
      role="region"
      aria-roledescription="carousel"
      aria-label="Holy Faith School photo slideshow"
      tabIndex={0}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") show(current - 1);
        if (event.key === "ArrowRight") show(current + 1);
      }}
      onTouchStart={(event) => {
        touchStart.current = event.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        if (touchStart.current === null) return;
        const end = event.changedTouches[0]?.clientX ?? touchStart.current;
        const distance = end - touchStart.current;
        if (Math.abs(distance) > 45) show(current + (distance < 0 ? 1 : -1));
        touchStart.current = null;
      }}
      className="relative h-[55vh] min-h-[360px] w-full overflow-hidden bg-slate-900 md:h-[70vh]"
    >
      {slideshowPhotos.map((photo, index) => (
        <img
          key={photo.src}
          src={photo.src}
          alt={photo.alt}
          width={1920}
          height={1080}
          fetchPriority={index === 0 ? "high" : undefined}
          loading={index === 0 ? "eager" : "lazy"}
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
            index === current ? "opacity-100" : "opacity-0"
          } ${photo.src.includes("school-photo-03") ? "object-[center_72%]" : "object-center"}`}
        />
      ))}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
      <div className="absolute inset-0 flex items-end justify-center pb-10 text-center text-white md:pb-14">
        <div>
          <h2 className="font-serif text-4xl font-bold drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] sm:text-5xl md:text-6xl">
            Holy Faith School
          </h2>
          <p className="mt-2 text-sm font-semibold tracking-wide drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] sm:text-base">
            Champawat, Uttarakhand
          </p>
        </div>
      </div>
      <button
        type="button"
        aria-label="Previous photo"
        onClick={() => show(current - 1)}
        className="absolute left-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-2xl text-slate-900 shadow"
      >
        ‹
      </button>
      <button
        type="button"
        aria-label="Next photo"
        onClick={() => show(current + 1)}
        className="absolute right-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-2xl text-slate-900 shadow"
      >
        ›
      </button>
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
        {slideshowPhotos.map((photo, index) => (
          <button
            key={photo.src}
            type="button"
            aria-label={`Show photo ${index + 1}`}
            aria-current={index === current ? "true" : undefined}
            onClick={() => show(index)}
            className={`size-2.5 rounded-full ${index === current ? "bg-white" : "bg-white/50"}`}
          />
        ))}
      </div>
      <p aria-live="polite" className="sr-only">
        Photo {current + 1} of {slideshowPhotos.length}: {slideshowPhotos[current]?.alt}
      </p>
    </section>
  );
}
