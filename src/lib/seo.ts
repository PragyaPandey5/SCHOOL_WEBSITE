const DEFAULT_SITE_URL = import.meta.env.DEV
  ? "http://localhost:3000"
  : "https://holyfaithschool.example";
const OG_IMAGE_PATH = "/images/og-image-placeholder.svg";

export function getSiteUrl() {
  const configuredUrl = import.meta.env.VITE_SITE_URL;
  if (!configuredUrl) return DEFAULT_SITE_URL;

  try {
    const url = new URL(configuredUrl);
    if (url.protocol === "https:" || url.protocol === "http:") {
      return url.toString().replace(/\/+$/, "");
    }
  } catch {
    return DEFAULT_SITE_URL;
  }
  return DEFAULT_SITE_URL;
}

export function absoluteSiteUrl(path: string) {
  return `${getSiteUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

export function createSeoHead(title: string, description: string, path: string) {
  const image = absoluteSiteUrl(OG_IMAGE_PATH);
  const url = absoluteSiteUrl(path);
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: url },
      { property: "og:image", content: image },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: image },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}

export function breadcrumbSchema(path: string, pageName: string) {
  const homeUrl = absoluteSiteUrl("/");
  const pageUrl = absoluteSiteUrl(path);
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: homeUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: pageName,
        item: pageUrl,
      },
    ],
  };
}
