import { createFileRoute } from "@tanstack/react-router";
import { PageHero } from "@/components/PageHero";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { createSeoHead } from "@/lib/seo";

export const Route = createFileRoute("/privacy")({
  head: () =>
    createSeoHead(
      "Privacy | Holy Faith School Champawat",
      "Read how Holy Faith School in Champawat handles admission and contact information shared by parents and guardians, including information about children.",
      "/privacy",
    ),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <PageHero
        eyebrow="Your privacy"
        title="Privacy policy"
        subtitle="A plain-language explanation of how we handle information submitted through this website."
      />
      <main className="container-page prose prose-neutral max-w-3xl py-16">
        <h2>Information we collect</h2>
        <p>
          When a parent or guardian contacts us or asks about admission, we may collect their name,
          email address, phone number, the student's name and requested class, and the message they
          choose to send. Please do not include sensitive information that is not needed for an
          enquiry.
        </p>
        <h2>How we use it</h2>
        <p>
          School staff use enquiry details only to reply, answer admission questions, arrange a
          follow-up, and maintain necessary school records. We do not sell this information or use
          it for unrelated advertising.
        </p>
        <h2>Children's information</h2>
        <p>
          A parent or legal guardian should submit information about a child. We collect only the
          details needed to respond to the enquiry and assess the requested admission. Do not send
          documents or sensitive child information through the public form.
        </p>
        <h2>Access, protection and retention</h2>
        <p>
          Enquiry messages are available only to authorised school administrators. We use access
          controls and reasonable safeguards, and keep the information only as long as needed for
          school follow-up, legal obligations or record keeping.
        </p>
        <h2>Your choices and questions</h2>
        <p>
          To request a correction or deletion, or to ask how your information is handled, contact
          the school at{" "}
          <a href="mailto:schoolholyfaith686@gmail.com">schoolholyfaith686@gmail.com</a> or call +91
          85340 17345 during office hours.
        </p>
        <p>Policy updated: {"{{PRIVACY_POLICY_DATE}}"}</p>
      </main>
      <SiteFooter />
    </div>
  );
}
