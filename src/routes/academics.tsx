import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PageHero } from "@/components/PageHero";
import { useWebsiteContent } from "@/lib/publicSiteContent";
import { ManagedPhoto } from "@/components/ManagedPhoto";
import { createSeoHead } from "@/lib/seo";

export const Route = createFileRoute("/academics")({
  head: () =>
    createSeoHead(
      "Academics | Holy Faith School Champawat",
      "Explore the Nursery to Class VIII curriculum at Holy Faith School, Champawat, with a balanced focus on core subjects, creativity and student growth.",
      "/academics",
    ),
  component: AcademicsPage,
});

const stages = [
  {
    name: "Pre-Primary",
    grades: "Nursery · LKG · UKG",
    body: "A warm, play-based foundation that introduces letters, numbers, rhymes, motor skills and early social learning.",
  },
  {
    name: "Primary",
    grades: "Classes I – V",
    body: "Core literacy and numeracy, environmental studies, language fluency (English & Hindi), and the beginnings of art, music and physical education.",
  },
  {
    name: "Upper Primary",
    grades: "Classes VI – VIII",
    body: "Structured study of Mathematics, Science, Social Studies, English, Hindi, Sanskrit and Computer Basics — with regular projects, lab work and assessments.",
  },
];

const subjects = [
  "English",
  "Hindi",
  "Mathematics",
  "Science",
  "Social Studies",
  "Sanskrit",
  "Computer",
  "Art & Craft",
  "Physical Education",
  "General Knowledge",
  "Moral Science",
  "Music",
];

function AcademicsPage() {
  const academicDescription = useWebsiteContent(
    "academic_description",
    "Our curriculum balances strong fundamentals with curiosity, creativity and character — so that every child leaves Class VIII well-prepared for the years ahead.",
  );
  const classesOffered = useWebsiteContent(
    "classes_offered",
    "Nursery, LKG, UKG and Classes I to VIII",
  );
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <PageHero
        eyebrow="Academics"
        title="A structured K–8 journey from first letters to confident learners."
        subtitle={academicDescription}
      />
      <section className="container-page pt-12">
        <ManagedPhoto slot="academic_classroom" title="Students learning in a classroom" />
      </section>

      <section className="container-page py-20">
        <div className="mb-6 rounded-xl border border-border bg-surface p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            Classes offered
          </p>
          <p className="mt-2 text-lg font-medium">{classesOffered}</p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {stages.map((s) => (
            <div key={s.name} className="rounded-2xl border border-border bg-surface p-7 shadow-sm">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-secondary">
                {s.grades}
              </p>
              <h3 className="mt-2 font-serif text-2xl font-semibold">{s.name}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-surface-2 py-20">
        <div className="container-page grid gap-12 md:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">
              Subjects
            </p>
            <h2 className="mt-3 font-serif text-3xl font-semibold md:text-4xl">
              Subjects we teach.
            </h2>
            <p className="mt-4 max-w-[48ch] text-muted-foreground">
              From the early years onward, our students engage with a broad spectrum of subjects
              designed for balanced intellectual, physical and creative development.
            </p>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {subjects.map((s) => (
              <li
                key={s}
                className="rounded-lg border border-border bg-surface px-4 py-3 text-sm font-medium text-foreground"
              >
                {s}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-page py-20">
        <div className="rounded-2xl border border-border bg-surface p-10 shadow-sm">
          <h2 className="font-serif text-3xl font-semibold">Our Approach</h2>
          <div className="mt-6 grid gap-8 text-muted-foreground md:grid-cols-2">
            <p>
              We believe children learn best when they feel safe, respected and curious. Our
              classrooms emphasise small-group attention, regular practice, and frequent
              encouragement.
            </p>
            <p>
              Continuous assessment — through classwork, projects, oral questions and term
              examinations — helps us understand each child's progress and support them where
              needed.
            </p>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
