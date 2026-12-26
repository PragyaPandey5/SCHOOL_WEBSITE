import { Link } from "@tanstack/react-router";
import { useWebsiteContent } from "@/lib/publicSiteContent";

export function SiteFooter() {
  const schoolName = "Holy Faith School";
  const description = useWebsiteContent(
    "school_description",
    "Nurturing young minds in Madli, Champawat. Quality K–8 education in a disciplined, joyful environment.",
  );
  const address = "Madli, Champawat, Uttarakhand, India";
  const phone = "+91 85340 17345";
  const email = useWebsiteContent("contact_email", "schoolholyfaith686@gmail.com");
  const socialLinks = useWebsiteContent("social_links", "");
  const links = socialLinks
    .split(/\r?\n/)
    .map((value) => {
      try {
        const url = new URL(value.trim());
        return url.protocol === "https:" || url.protocol === "http:" ? url : null;
      } catch {
        return null;
      }
    })
    .filter((url): url is URL => url !== null);
  return (
    <footer className="mt-24 border-t border-border bg-surface">
      <div className="container-page grid gap-12 py-16 md:grid-cols-3">
        <div>
          <div className="mb-4 flex items-center gap-3">
            <div className="grid size-9 place-items-center rounded-full bg-primary font-serif text-sm font-bold text-primary-foreground">
              HF
            </div>
            <span className="font-serif text-xl font-semibold text-primary">{schoolName}</span>
          </div>
          <p className="max-w-[34ch] text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>

        <div>
          <h4 className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-foreground">
            Explore
          </h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>
              <Link to="/about" className="hover:text-primary">
                About Us
              </Link>
            </li>
            <li>
              <Link to="/academics" className="hover:text-primary">
                Academics
              </Link>
            </li>

            <li>
              <Link to="/infrastructure" className="hover:text-primary">
                Infrastructure
              </Link>
            </li>
            <li>
              <Link to="/activities" className="hover:text-primary">
                Activities
              </Link>
            </li>
            <li>
              <Link to="/gallery" className="hover:text-primary">
                School gallery
              </Link>
            </li>
            <li>
              <Link to="/notices" className="hover:text-primary">
                School notices
              </Link>
            </li>
            <li>
              <Link to="/faculty" className="hover:text-primary">
                Faculty
              </Link>
            </li>
            <li>
              <Link to="/fees" className="hover:text-primary">
                Fees
              </Link>
            </li>
            <li>
              <Link to="/principal-message" className="hover:text-primary">
                Principal's message
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="hover:text-primary">
                Privacy policy
              </Link>
            </li>
            <li>
              <Link to="/admissions" className="hover:text-primary">
                Admissions
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-foreground">
            Contact
          </h4>
          <ul className="space-y-3 text-sm text-muted-foreground">
            <li>
              <span className="block text-[10px] font-semibold uppercase tracking-widest text-foreground/60">
                Address
              </span>
              {address}
            </li>
            <li>
              <span className="block text-[10px] font-semibold uppercase tracking-widest text-foreground/60">
                Phone
              </span>
              <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="hover:text-primary">
                {phone}
              </a>
            </li>
            <li>
              <span className="block text-[10px] font-semibold uppercase tracking-widest text-foreground/60">
                Email
              </span>
              <a href={`mailto:${email}`} className="break-all hover:text-primary">
                {email}
              </a>
            </li>
          </ul>
          {links.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-3 text-sm text-muted-foreground">
              {links.map((url) => (
                <a
                  key={url.href}
                  href={url.href}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-primary"
                >
                  {url.hostname.replace(/^www\./, "")}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="border-t border-border">
        <div className="container-page flex flex-col items-center justify-between gap-3 py-6 text-xs text-muted-foreground md:flex-row">
          <p>© {new Date().getFullYear()} Holy Faith School, Champawat. All rights reserved.</p>
          <p>
            Nursery to Class VIII ·{" "}
            <Link to="/auth" className="hover:text-primary">
              Owner Login
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
