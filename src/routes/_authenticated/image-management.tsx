import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  getImageRecordForSlot,
  listUploadedImages,
  removeImageFromSlot,
  saveImageMetadata,
  setImagePublished,
  uploadImageForSlot,
  type SiteImage,
} from "@/lib/imageManager";

type ImageSlot = {
  key: string;
  title: string;
  section: string;
};

const IMAGE_SLOTS: ImageSlot[] = [
  { key: "homepage_hero", title: "Homepage hero", section: "Homepage" },
  { key: "homepage_campus", title: "Campus photograph", section: "Homepage" },
  { key: "about_school", title: "About the school", section: "About Us" },
  { key: "about_manager", title: "Principal or manager portrait", section: "About Us" },
  { key: "school_building", title: "School building", section: "School campus" },
  { key: "infrastructure_hero", title: "Campus facilities", section: "Infrastructure" },
  { key: "classrooms", title: "Classrooms", section: "Infrastructure" },
  { key: "science_laboratory", title: "Science laboratory", section: "Infrastructure" },
  { key: "school_library", title: "Library", section: "Infrastructure" },
  { key: "sports_playground", title: "Sports and playground", section: "Infrastructure" },
  { key: "activities_hero", title: "Student activities", section: "Activities and events" },
  { key: "cultural_events", title: "Cultural events", section: "Activities and events" },
  { key: "annual_functions", title: "Annual functions", section: "Activities and events" },
  { key: "teachers_faculty", title: "Teachers and faculty", section: "School community" },
  { key: "student_activities", title: "Student activities", section: "School community" },
  { key: "gallery_feature", title: "Gallery feature", section: "School gallery" },
];

export const Route = createFileRoute("/_authenticated/image-management")({
  head: () => ({
    meta: [
      { title: "Image Manager | Holy Faith School Champawat" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: ImageManagementPage,
});

function ImageManagementPage() {
  const [images, setImages] = useState<SiteImage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    listUploadedImages()
      .then(async (rows) => {
        const previewRows = await Promise.all(
          rows.map(async (row) => {
            if (row.is_published) return row;
            const full = await getImageRecordForSlot(row.slot_key);
            return full ?? row;
          }),
        );
        if (active) setImages(previewRows);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Unable to load images.");
        }
      });
    return () => {
      active = false;
    };
  }, [refresh]);

  const refreshImages = () => setRefresh((current) => current + 1);

  return (
    <main className="container-page py-8 md:py-10">
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          Owner workspace
        </p>
        <h2 className="mt-2 font-serif text-3xl font-semibold text-[#4f1920]">Image management</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Upload authentic school photos from your computer, preview them and publish them to the
          selected website section. Unpublished uploads remain in private storage.
        </p>
      </header>
      {error && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="mb-4 text-sm font-medium text-secondary">
          {message}
        </p>
      )}
      <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
        {IMAGE_SLOTS.map((slot) => (
          <ImageSlotCard
            key={slot.key}
            slot={slot}
            image={images.find((item) => item.slot_key === slot.key) ?? null}
            onChanged={(notice) => {
              setMessage(notice);
              setError(null);
              refreshImages();
            }}
            onError={(notice) => {
              setError(notice);
              setMessage(null);
            }}
          />
        ))}
      </div>
    </main>
  );
}

function ImageSlotCard({
  slot,
  image,
  onChanged,
  onError,
}: {
  slot: ImageSlot;
  image: SiteImage | null;
  onChanged: (message: string) => void;
  onError: (message: string) => void;
}) {
  const [record, setRecord] = useState<SiteImage | null>(image);
  const [title, setTitle] = useState(image?.title ?? slot.title);
  const [description, setDescription] = useState(image?.description ?? "");
  const [section, setSection] = useState(image?.section ?? slot.section);
  const [preview, setPreview] = useState<string | null>(image?.image_url ?? null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setRecord(image);
    setTitle(image?.title ?? slot.title);
    setDescription(image?.description ?? "");
    setSection(image?.section ?? slot.section);
    setPreview(image?.image_url ?? null);
  }, [image, slot.section, slot.title]);

  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const onSelectFile = (nextFile?: File) => {
    if (!nextFile) return;
    setFile(nextFile);
    setErrorForSlot(null);
  };
  const [errorForSlot, setErrorForSlot] = useState<string | null>(null);

  const saveDraft = async () => {
    if (!file) {
      if (!record) {
        onError("Choose an image file before saving.");
        return;
      }
      setBusy(true);
      try {
        await saveImageMetadata(slot.key, {
          title: title.trim() || slot.title,
          description: description.trim(),
          section,
        });
        const freshRecord = await getImageRecordForSlot(slot.key);
        setRecord(freshRecord);
        onChanged("Image details saved.");
      } catch (saveError) {
        onError(saveError instanceof Error ? saveError.message : "Unable to save image details.");
      } finally {
        setBusy(false);
      }
      return;
    }
    setBusy(true);
    const result = await uploadImageForSlot(slot.key, file, {
      title: title.trim() || slot.title,
      description: description.trim(),
      section,
    });
    setBusy(false);
    if (!result.success || !result.url) {
      const notice = result.error ?? "Image upload failed.";
      setErrorForSlot(notice);
      onError(notice);
      return;
    }
    setFile(null);
    setPreview(result.url);
    onChanged(`${title || slot.title} saved privately as a draft.`);
    const freshRecord = await getImageRecordForSlot(slot.key);
    setRecord(freshRecord);
  };

  const publish = async () => {
    setBusy(true);
    try {
      await setImagePublished(slot.key, true);
      const freshRecord = await getImageRecordForSlot(slot.key);
      setRecord(freshRecord);
      setPreview(freshRecord?.image_url ?? null);
      onChanged(`${title || slot.title} published to ${section}.`);
    } catch (publishError) {
      onError(publishError instanceof Error ? publishError.message : "Unable to publish image.");
    } finally {
      setBusy(false);
    }
  };

  const unpublish = async () => {
    setBusy(true);
    try {
      await setImagePublished(slot.key, false);
      const freshRecord = await getImageRecordForSlot(slot.key);
      setRecord(freshRecord);
      setPreview(freshRecord?.image_url ?? null);
      onChanged(`${title || slot.title} removed from the public website.`);
    } catch (unpublishError) {
      onError(
        unpublishError instanceof Error ? unpublishError.message : "Unable to unpublish image.",
      );
    } finally {
      setBusy(false);
    }
  };

  const deleteImage = async () => {
    if (!window.confirm(`Delete the image assigned to “${slot.title}”?`)) return;
    setBusy(true);
    try {
      await removeImageFromSlot(slot.key);
      setRecord(null);
      setPreview(null);
      setFile(null);
      onChanged(`${slot.title} image deleted.`);
    } catch (deleteError) {
      onError(deleteError instanceof Error ? deleteError.message : "Unable to delete image.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="overflow-hidden rounded-2xl border border-[#e3d8c5] bg-[#fffdf8] shadow-sm">
      <div className="flex aspect-[16/10] items-center justify-center bg-[#efe6d6]">
        {preview ? (
          <img
            src={preview}
            alt={title || slot.title}
            onError={() => setPreview("/images/campus.svg")}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="px-8 text-center text-sm text-[#766453]">
            <img src="/images/campus.svg" alt="" className="mx-auto mb-2 size-14 opacity-70" />
            No school photo uploaded yet
          </div>
        )}
      </div>
      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#4f1920]">{slot.title}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {record?.is_published ? "Published" : record ? "Private draft" : "No image"}
            </p>
          </div>
        </div>
        <label className="grid gap-1 text-xs font-semibold">
          Image title
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={120}
            className="rounded-md border border-border bg-white px-3 py-2 text-sm font-normal"
          />
        </label>
        <label className="grid gap-1 text-xs font-semibold">
          Description
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={500}
            rows={2}
            className="rounded-md border border-border bg-white px-3 py-2 text-sm font-normal"
          />
        </label>
        <label className="grid gap-1 text-xs font-semibold">
          Website section
          <select
            value={section}
            onChange={(event) => setSection(event.target.value)}
            className="rounded-md border border-border bg-white px-3 py-2 text-sm font-normal"
          >
            {[...new Set(IMAGE_SLOTS.map((item) => item.section))].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        {errorForSlot && (
          <p role="alert" className="text-xs text-destructive">
            {errorForSlot}
          </p>
        )}
        <label
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            onSelectFile(event.dataTransfer.files[0]);
          }}
          className="block cursor-pointer rounded-lg border border-dashed border-[#b99479] bg-white px-3 py-3 text-center text-xs text-muted-foreground hover:bg-[#f7f1e5]"
        >
          {file ? file.name : "Drop a photograph here or click to choose"}
          <input
            type="file"
            accept="image/avif,image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(event) => onSelectFile(event.target.files?.[0])}
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={(!file && !record) || busy}
            onClick={() => void saveDraft()}
            className="rounded-md border border-[#8d6a53] px-3 py-2 text-xs font-semibold text-[#59151f] disabled:opacity-50"
          >
            {busy && file ? "Saving…" : "Save changes"}
          </button>
          <button
            type="button"
            disabled={(!record?.storage_path && !record?.image_url) || busy}
            onClick={() => void publish()}
            className="rounded-md bg-[#59151f] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            Publish changes
          </button>
          {record?.is_published && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void unpublish()}
              className="rounded-md border border-border px-3 py-2 text-xs"
            >
              Unpublish
            </button>
          )}
          {record && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void deleteImage()}
              className="rounded-md border border-destructive/40 px-3 py-2 text-xs text-destructive"
            >
              Delete
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
