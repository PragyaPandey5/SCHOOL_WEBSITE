import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHero } from "@/components/PageHero";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { createSeoHead } from "@/lib/seo";

type GalleryImage = Tables<"gallery_images">;

export const Route = createFileRoute("/gallery")({
  head: () =>
    createSeoHead(
      "Gallery | Holy Faith School Champawat",
      "Browse school-life photos, student activities and campus events at Holy Faith School in Madli, Champawat, Uttarakhand, India. Discover our school community.",
      "/gallery",
    ),
  component: PublicGalleryPage,
});

function PublicGalleryPage() {
  const [photos, setPhotos] = useState<GalleryImage[]>([]);
  const [selectedPhoto, setSelectedPhoto] = useState<GalleryImage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    supabase
      .from("gallery_images")
      .select("*")
      .eq("is_published", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false })
      .then(({ data, error: queryError }) => {
        if (!active) return;
        if (queryError) {
          if (import.meta.env.DEV)
            console.warn(
              "Unable to load published gallery images; showing the empty state.",
              queryError,
            );
          setError("The school gallery is temporarily unavailable.");
        } else {
          setPhotos(data ?? []);
        }
        setLoading(false);
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (import.meta.env.DEV)
          console.warn("Unable to load published gallery images; showing the empty state.", error);
        setPhotos([]);
        setError("The school gallery is temporarily unavailable.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const imageUrl = (path: string) =>
    supabase.storage.from("school-media").getPublicUrl(path).data.publicUrl;

  const categories = [...new Set(photos.map((photo) => photo.category))];

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <PageHero
        eyebrow="School life"
        title="Photographs and events at Holy Faith School."
        subtitle="A collection of school photographs published by the school."
      />
      <main className="container-page space-y-12 py-16">
        {error ? (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-4">
            {error}
          </p>
        ) : loading ? (
          <p role="status" className="text-center text-muted-foreground">
            Loading gallery…
          </p>
        ) : photos.length ? (
          categories.map((category) => (
            <section key={category} aria-labelledby={`gallery-${category}`}>
              <h2 id={`gallery-${category}`} className="mb-5 font-serif text-2xl font-semibold">
                {category}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {photos
                  .filter((photo) => photo.category === category)
                  .map((photo) => (
                    <figure
                      key={photo.id}
                      className="overflow-hidden rounded-xl border border-border bg-surface"
                    >
                      <button
                        type="button"
                        className="block w-full text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        onClick={() => setSelectedPhoto(photo)}
                        aria-label={`Open photo: ${photo.caption || photo.category}`}
                      >
                        <img
                          src={imageUrl(photo.image_path)}
                          alt={`${photo.caption || photo.category} at Holy Faith School`}
                          width={1200}
                          height={900}
                          loading="lazy"
                          onError={(event) => {
                            event.currentTarget.src = "/images/school-photo-placeholder.svg";
                          }}
                          className="aspect-[4/3] w-full bg-[#f7f1e5] object-cover"
                        />
                        {photo.caption && (
                          <figcaption className="p-4 text-sm text-muted-foreground">
                            {photo.caption}
                          </figcaption>
                        )}
                      </button>
                    </figure>
                  ))}
              </div>
            </section>
          ))
        ) : (
          <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
            <img
              src="/images/school-photo-placeholder.svg"
              alt=""
              width={1200}
              height={900}
              loading="lazy"
              className="mx-auto mb-4 size-40 object-contain opacity-75"
            />
            <h2 className="font-serif text-xl font-semibold text-[#4f1920]">
              School photographs coming soon
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Published school photos will appear here.
            </p>
          </div>
        )}
      </main>
      <Dialog
        open={selectedPhoto !== null}
        onOpenChange={(open) => !open && setSelectedPhoto(null)}
      >
        <DialogContent className="max-w-4xl">
          {selectedPhoto && (
            <>
              <DialogTitle>{selectedPhoto.caption || selectedPhoto.category}</DialogTitle>
              <DialogDescription>Holy Faith School gallery photograph</DialogDescription>
              <img
                src={imageUrl(selectedPhoto.image_path)}
                alt={`${selectedPhoto.caption || selectedPhoto.category} at Holy Faith School`}
                width={1200}
                height={900}
                onError={(event) => {
                  event.currentTarget.src = "/images/school-photo-placeholder.svg";
                }}
                className="max-h-[70vh] w-full rounded-lg object-contain"
              />
            </>
          )}
        </DialogContent>
      </Dialog>
      <SiteFooter />
    </div>
  );
}
