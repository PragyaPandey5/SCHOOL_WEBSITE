import type { ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import { breadcrumbSchema } from "@/lib/seo";

export function PageHero({
  eyebrow,
  title,
  subtitle,
  children,
  backgroundImage,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
  backgroundImage?: string;
}) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <section id="main-content" tabIndex={-1} className="relative border-b border-border">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema(pathname, title)) }}
      />
      {backgroundImage && (
        <img
          src={backgroundImage}
          alt="Holy Faith School campus in Madli, Champawat"
          width={1600}
          height={900}
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      )}
      {backgroundImage && (
        <div className="absolute inset-0 bg-gradient-to-b from-black/35 to-transparent" />
      )}

      <div className="container-page relative z-10 py-16 md:py-20">
        {eyebrow && (
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.22em] text-primary">
            {eyebrow}
          </p>
        )}

        <h1 className="max-w-[22ch] text-balance text-4xl font-semibold text-foreground md:text-5xl">
          {title}
        </h1>

        {subtitle && (
          <p className="mt-5 max-w-[58ch] text-pretty text-base leading-relaxed text-muted-foreground md:text-lg">
            {subtitle}
          </p>
        )}

        {children}
      </div>
    </section>
  );
}
