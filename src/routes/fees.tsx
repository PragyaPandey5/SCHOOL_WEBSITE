import { createFileRoute } from "@tanstack/react-router";
import { PageHero } from "@/components/PageHero";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { createSeoHead } from "@/lib/seo";

export const Route = createFileRoute("/fees")({
  head: () =>
    createSeoHead(
      "Fees | Holy Faith School Champawat",
      "View fee information for Nursery to Class VIII at Holy Faith School, Champawat. Contact the office for the current schedule and payment details.",
      "/fees",
    ),
  component: FeesPage,
});

function FeesPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <PageHero
        eyebrow="Admissions"
        title="Fees and payment information"
        subtitle="Please contact the school office to confirm the current fee schedule and payment options."
      />
      <main className="container-page py-16">
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <caption className="p-5 text-left font-serif text-xl font-semibold">
              Fee structure — {"{{ACADEMIC_SESSION}}"}
            </caption>
            <thead className="bg-surface-2">
              <tr>
                <th scope="col" className="p-4">
                  Class group
                </th>
                <th scope="col" className="p-4">
                  Admission fee
                </th>
                <th scope="col" className="p-4">
                  Tuition fee
                </th>
                <th scope="col" className="p-4">
                  Other charges
                </th>
              </tr>
            </thead>
            <tbody>
              {["Nursery–UKG", "Classes I–V", "Classes VI–VIII"].map((group) => (
                <tr key={group} className="border-t border-border">
                  <th scope="row" className="p-4 font-medium">
                    {group}
                  </th>
                  <td className="p-4">{"{{ADMISSION_FEE}}"}</td>
                  <td className="p-4">{"{{TUITION_FEE}}"}</td>
                  <td className="p-4">{"{{OTHER_FEES}}"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-5 text-sm text-muted-foreground">
          For the confirmed fee schedule, please call{" "}
          <a className="font-semibold text-primary underline" href="tel:+918534017345">
            +91 85340 17345
          </a>{" "}
          during office hours (Monday–Saturday, 9 AM–3 PM).
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
