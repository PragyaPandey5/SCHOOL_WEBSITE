import { createFileRoute } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { isSupabaseConfigured, supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PageHero } from "@/components/PageHero";
import { Toaster } from "@/components/ui/sonner";
import { TurnstileWidget } from "@/components/TurnstileWidget";
import { createSeoHead } from "@/lib/seo";
import { contactSchema, type ContactForm } from "@/lib/form-schemas";
import { SocialLinks } from "@/components/SocialLinks";
import { schoolLocation } from "@/lib/location";

export const Route = createFileRoute("/contact")({
  head: () =>
    createSeoHead(
      "Contact | Holy Faith School Champawat",
      "Contact Holy Faith School in Madli, Champawat, Uttarakhand for admission and general enquiries. Call +91 85340 17345 or email schoolholyfaith686@gmail.com.",
      "/contact",
    ),
  component: ContactPage,
});

function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submissionNotice, setSubmissionNotice] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);
  const schoolPhone = "+91 85340 17345";
  const schoolEmail = "schoolholyfaith686@gmail.com";
  const schoolAddress = "Madli, Champawat, Uttarakhand, India";
  const mapEmbedUrl = schoolLocation.embedUrl;
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactForm>({ resolver: zodResolver(contactSchema) });

  const onSubmit = async (data: ContactForm) => {
    setSubmitError(null);
    if (!isSupabaseConfigured) {
      setSubmitError("Online messages are not configured. Please call or email the school office.");
      return;
    }
    if (!turnstileToken) {
      setSubmitError("Please complete the security verification before sending your message.");
      return;
    }

    try {
      const { data: result, error } = await supabase.functions.invoke("submit-contact", {
        body: { ...data, turnstileToken },
      });
      const response = result as { success?: unknown; notificationSent?: unknown } | null;
      if (error || response?.success !== true) {
        throw error ?? new Error("The submission function did not confirm receipt.");
      }
      setSubmissionNotice(
        response.notificationSent === false
          ? "Your message was received, but the school email alert could not be sent. Please call the office if your request is urgent."
          : "Thank you — your message has been received. The school office will follow up during office hours (Monday–Saturday, 9 AM–3 PM).",
      );
      setSubmitted(true);
      reset();
      setTurnstileToken("");
      setTurnstileReset((value) => value + 1);
      toast.success("Your message has been sent. The school office will reply shortly.");
    } catch (error) {
      if (import.meta.env.DEV) console.warn("Contact message submission failed.", error);
      setSubmitError(
        "The online contact service is unavailable or not deployed yet. Please try again later, call the school, or email the office.",
      );
      toast.error("The online contact service is unavailable. Please contact the school directly.");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <PageHero
        eyebrow="Contact us"
        title="We'd love to hear from you."
        subtitle="For admission queries, school visits or any other questions, reach out through any of the channels below — or visit our office in Madli, Champawat."
      />

      <section className="container-page py-16">
        <div className="grid gap-6 md:grid-cols-3">
          <Card icon="📍" title="Address">
            {schoolAddress}
          </Card>
          <Card icon="📞" title="Phone">
            <a className="hover:text-primary" href={`tel:${schoolPhone.replace(/[^\d+]/g, "")}`}>
              {schoolPhone}
            </a>
            <br />
            <span className="text-xs text-muted-foreground">Mon – Sat, 9 AM – 3 PM</span>
          </Card>
          <Card icon="✉" title="Email">
            <a className="break-all hover:text-primary" href={`mailto:${schoolEmail}`}>
              {schoolEmail}
            </a>
          </Card>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-[1.25fr_1fr]">
          <div className="rounded-[1.75rem] border border-border/70 bg-white/80 p-8 shadow-[0_18px_48px_-24px_rgba(15,23,42,0.25)] backdrop-blur">
            <h2 className="font-serif text-3xl font-semibold">Send us a message</h2>
            <p className="mt-3 text-sm text-muted-foreground">
              Use this form for general enquiries, admission questions, or school visit requests.
              Our team will reply shortly.
            </p>

            {submitted && (
              <div
                role="status"
                aria-live="polite"
                className="mt-6 rounded-2xl border border-secondary/30 bg-secondary/10 px-4 py-3 text-sm text-secondary"
              >
                {submissionNotice}
              </div>
            )}
            {submitError && (
              <div
                role="alert"
                aria-live="assertive"
                className="mt-6 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
              >
                {submitError}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="mt-8 grid gap-5">
              <Field label="Your name" error={errors.name?.message}>
                <input
                  {...register("name")}
                  type="text"
                  maxLength={80}
                  className="form-input"
                  placeholder="e.g. Anjali Sharma"
                />
              </Field>
              <Field label="Email address" error={errors.email?.message}>
                <input
                  {...register("email")}
                  type="email"
                  maxLength={120}
                  className="form-input"
                  placeholder="you@example.com"
                />
              </Field>
              <Field label="Phone number" error={errors.phone?.message}>
                <input
                  {...register("phone")}
                  type="tel"
                  maxLength={15}
                  className="form-input"
                  placeholder="e.g. 8534017345"
                />
              </Field>
              <Field label="Message" error={errors.message?.message}>
                <textarea
                  {...register("message")}
                  rows={5}
                  maxLength={1000}
                  className="form-input"
                  placeholder="Write your question or comment here."
                />
              </Field>
              <div
                aria-hidden="true"
                className="absolute -left-[10000px] h-px w-px overflow-hidden"
              >
                <label>
                  Leave this field empty
                  <input {...register("website")} type="text" tabIndex={-1} autoComplete="off" />
                </label>
              </div>
              <TurnstileWidget key={turnstileReset} onVerify={setTurnstileToken} />
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-60"
              >
                {isSubmitting ? "Sending…" : "Send message"}
              </button>
            </form>
          </div>

          <div className="space-y-6">
            <a
              href={`mailto:${schoolEmail}?subject=General%20Enquiry`}
              className="rounded-[1.5rem] border border-border bg-primary p-8 text-primary-foreground shadow-[0_16px_40px_-18px_rgba(146,64,14,0.8)] transition hover:-translate-y-0.5 hover:opacity-95"
            >
              <h3 className="font-serif text-2xl font-semibold">Email the office</h3>
              <p className="mt-2 text-sm text-primary-foreground/80">
                Drop us a message for admission queries, fee structure, or anything else.
              </p>
              <span className="mt-6 inline-flex text-sm font-semibold">Open mail app →</span>
            </a>
            <a
              href="tel:+918534017345"
              className="rounded-[1.5rem] border border-border bg-surface p-8 transition hover:-translate-y-0.5 hover:bg-surface-2"
            >
              <h3 className="font-serif text-2xl font-semibold">Call the school</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Speak directly to our office between 9 AM and 3 PM, Monday to Saturday.
              </p>
              <span className="mt-6 inline-flex text-sm font-semibold text-primary">
                {schoolPhone} →
              </span>
            </a>
          </div>
        </div>
      </section>

      <section className="bg-surface-2 py-16">
        <div className="container-page">
          <img
            src="/images/school-photo-01.webp"
            alt="Holy Faith School students gathered for a dance competition"
            width={1600}
            height={700}
            loading="lazy"
            className="mb-6 aspect-[16/7] w-full rounded-2xl object-cover"
          />
          <div className="mb-6">
            <h2 className="mb-3 font-serif text-xl font-semibold">Follow Holy Faith School</h2>
            <SocialLinks />
          </div>
          <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
            <iframe
              title="Map showing Holy Faith School location in Champawat"
              src={mapEmbedUrl}
              className="h-[420px] w-full"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
            <div className="p-4">
              <a
                href={schoolLocation.directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex rounded-md bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground"
              >
                Get directions / Open in Google Maps
              </a>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
      <Toaster position="top-right" richColors />

      <style>{`
        .form-input {
          width: 100%;
          border-radius: 1rem;
          border: 1px solid var(--color-border);
          background-color: rgba(255,255,255,0.92);
          padding: 0.8rem 0.95rem;
          font-size: 0.95rem;
          color: var(--color-foreground);
          outline: none;
          box-shadow: inset 0 1px 2px rgba(15,23,42,0.03);
          transition: all 180ms ease;
        }
        .form-input:focus {
          border-color: var(--color-primary);
          box-shadow: 0 0 0 4px color-mix(in oklab, var(--color-primary) 18%, transparent);
        }
        .form-input::placeholder {
          color: #64748b;
          opacity: 1;
        }
      `}</style>
    </div>
  );
}

function Card({ icon, title, children }: { icon: string; title: string; children: ReactNode }) {
  return (
    <div className="rounded-[1.5rem] border border-border/70 bg-surface p-6 text-foreground shadow-[0_16px_44px_-24px_rgba(15,23,42,0.25)]">
      <div className="grid size-12 place-items-center rounded-xl bg-primary/10 text-2xl">
        {icon}
      </div>
      <h3 className="mt-5 font-serif text-lg font-semibold">{title}</h3>
      <div className="mt-2 text-sm leading-relaxed text-foreground/80">{children}</div>
    </div>
  );
}

function Field({
  label,
  error,
  children,
  className,
}: {
  label: string;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-foreground">
        {label}
      </span>
      {children}
      {error && <span className="mt-2 block text-xs text-destructive">{error}</span>}
    </label>
  );
}
