import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { generateId } from "@/lib/generateId";
import type { Tables } from "@/integrations/supabase/types";

type Album = Tables<"gallery_albums">;
type Photo = Tables<"gallery_photos">;
type AlbumDraft = Tables<"gallery_album_drafts">;
type PhotoDraft = Tables<"gallery_photo_drafts">;
type ManagedAlbum = Album & Pick<AlbumDraft, "title" | "description" | "event_date">;
type ManagedPhoto = Photo &
  Pick<PhotoDraft, "title" | "description"> & { draft_storage_path: string | null };

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const IMAGE_TYPES = new Set(["image/avif", "image/jpeg", "image/png", "image/webp"]);

export const Route = createFileRoute("/_authenticated/gallery-management")({
  head: () => ({
    meta: [
      { title: "Gallery Manager | Holy Faith School Champawat" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: GalleryManagementPage,
});

function GalleryManagementPage() {
  const [albums, setAlbums] = useState<ManagedAlbum[]>([]);
  const [photos, setPhotos] = useState<ManagedPhoto[]>([]);
  const [selectedAlbum, setSelectedAlbum] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = async () => {
    const [albumResult, albumDraftResult, photoResult, photoDraftResult] = await Promise.all([
      supabase.from("gallery_albums").select("*").order("event_date", { ascending: false }),
      supabase.from("gallery_album_drafts").select("*"),
      supabase.from("gallery_photos").select("*").order("created_at", { ascending: false }),
      supabase.from("gallery_photo_drafts").select("*"),
    ]);
    if (
      albumResult.error ||
      albumDraftResult.error ||
      photoResult.error ||
      photoDraftResult.error
    ) {
      setError(
        albumResult.error?.message ??
          albumDraftResult.error?.message ??
          photoResult.error?.message ??
          photoDraftResult.error?.message ??
          "Unable to load gallery.",
      );
      return;
    }
    const albumDrafts = new Map(albumDraftResult.data.map((draft) => [draft.album_id, draft]));
    const photoDrafts = new Map(photoDraftResult.data.map((draft) => [draft.photo_id, draft]));
    setAlbums(
      albumResult.data.map((album) => {
        const draft = albumDrafts.get(album.id);
        return {
          ...album,
          title: draft?.title ?? album.title,
          description: draft?.description ?? album.description,
          event_date: draft?.event_date ?? album.event_date,
        };
      }),
    );
    const managedPhotos = await Promise.all(
      photoResult.data.map(async (photo) => {
        const draft = photoDrafts.get(photo.id);
        const draftPath = draft?.storage_path ?? (!photo.is_published ? photo.storage_path : null);
        let photoUrl = photo.url;
        if (draftPath) {
          const { data: signed, error: signedError } = await supabase.storage
            .from("site-image-drafts")
            .createSignedUrl(draftPath, 60 * 60);
          if (signedError) {
            setError(signedError.message);
          } else {
            photoUrl = signed.signedUrl;
          }
        }
        return {
          ...photo,
          url: photoUrl,
          title: draft?.title ?? photo.title,
          description: draft?.description ?? photo.description,
          draft_storage_path: draftPath,
        };
      }),
    );
    setPhotos(managedPhotos);
  };

  useEffect(() => {
    void load();
  }, []);

  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);

  const createAlbum = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    const { data, error: createError } = await supabase
      .from("gallery_albums")
      .insert({
        title: title.trim(),
        description: description.trim(),
        event_date: eventDate || null,
        is_published: false,
      })
      .select("*")
      .single();
    setBusy(false);
    if (createError) {
      setError(createError.message);
      return;
    }
    const { error: draftError } = await supabase.from("gallery_album_drafts").insert({
      album_id: data.id,
      title: title.trim(),
      description: description.trim(),
      event_date: eventDate || null,
    });
    if (draftError) {
      setError(draftError.message);
      return;
    }
    setTitle("");
    setDescription("");
    setEventDate("");
    setSelectedAlbum(data.id);
    setMessage("Album saved as a draft. Add photographs before publishing.");
    await load();
  };

  const validateFiles = (selected: FileList | File[]) => {
    const next = Array.from(selected);
    const invalid = next.find((file) => !IMAGE_TYPES.has(file.type) || file.size > MAX_IMAGE_SIZE);
    if (invalid) {
      setError(
        !IMAGE_TYPES.has(invalid.type)
          ? `${invalid.name} is not a supported image. Use JPEG, PNG, WebP or AVIF.`
          : `${invalid.name} is larger than 10 MB.`,
      );
      return;
    }
    setError(null);
    setFiles(next);
  };

  const uploadPhotos = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedAlbum || files.length === 0) {
      setError("Create or select an album and choose at least one photograph.");
      return;
    }
    setBusy(true);
    setError(null);
    let uploadedCount = 0;
    try {
      for (const file of files) {
        const path = `${selectedAlbum}/${generateId()}-${safeFileName(file.name)}`;
        const { error: storageError } = await supabase.storage
          .from("site-image-drafts")
          .upload(path, file, { contentType: file.type, upsert: false });
        if (storageError)
          throw new Error(`Supabase Storage upload failed: ${storageError.message}`);

        const { data: signed, error: signedError } = await supabase.storage
          .from("site-image-drafts")
          .createSignedUrl(path, 60 * 60);
        if (signedError) throw signedError;

        const photoTitle = file.name.replace(/\.[^.]+$/, "");
        const { data: photo, error: insertError } = await supabase
          .from("gallery_photos")
          .insert({
            album_id: selectedAlbum,
            title: photoTitle,
            caption: "",
            description: "",
            section: "School gallery",
            event_date: albums.find((album) => album.id === selectedAlbum)?.event_date ?? null,
            url: signed.signedUrl,
            storage_path: path,
            is_published: false,
          })
          .select("id")
          .single();
        if (insertError) {
          await supabase.storage.from("site-image-drafts").remove([path]);
          throw insertError;
        }
        const { error: draftError } = await supabase.from("gallery_photo_drafts").insert({
          photo_id: photo.id,
          title: photoTitle,
          description: "",
          storage_path: path,
        });
        if (draftError) {
          await supabase.from("gallery_photos").delete().eq("id", photo.id);
          await supabase.storage.from("site-image-drafts").remove([path]);
          throw draftError;
        }
        uploadedCount += 1;
      }
      setFiles([]);
      setMessage(
        `${uploadedCount} photograph${uploadedCount === 1 ? "" : "s"} saved privately to the album.`,
      );
      await load();
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Photo upload failed.");
    } finally {
      setBusy(false);
    }
  };

  const publishAlbum = async (album: ManagedAlbum, published: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const albumPhotos = photos.filter((photo) => photo.album_id === album.id);
      if (published) {
        for (const photo of albumPhotos) {
          const draftPath =
            photo.draft_storage_path ?? (!photo.is_published ? photo.storage_path : null);
          let publicPath = photo.is_published ? photo.storage_path : null;
          let publicUrl = photo.is_published ? photo.url : null;
          if (draftPath) {
            const { data: file, error: downloadError } = await supabase.storage
              .from("site-image-drafts")
              .download(draftPath);
            if (downloadError) throw downloadError;
            const path = `gallery/${album.id}/${generateId()}-${safeFileName(photo.title)}`;
            const { error: uploadError } = await supabase.storage
              .from("site-images")
              .upload(path, file, { contentType: file.type, upsert: false });
            if (uploadError)
              throw new Error(`Supabase Storage upload failed: ${uploadError.message}`);
            const { data: publicUrlResult } = supabase.storage
              .from("site-images")
              .getPublicUrl(path);
            publicPath = path;
            publicUrl = publicUrlResult.publicUrl;
          }
          const { error: photoError } = await supabase
            .from("gallery_photos")
            .update({
              ...(publicPath && publicUrl ? { url: publicUrl, storage_path: publicPath } : {}),
              title: photo.title,
              description: photo.description,
              is_published: true,
            })
            .eq("id", photo.id);
          if (photoError) throw photoError;
          if (draftPath) {
            const { error: cleanupError } = await supabase.storage
              .from("site-image-drafts")
              .remove([draftPath]);
            if (cleanupError) {
              console.error("Could not remove the private photo copy.", cleanupError);
            }
          }
          if (photo.is_published && photo.storage_path && publicPath !== photo.storage_path) {
            const { error: cleanupError } = await supabase.storage
              .from("site-images")
              .remove([photo.storage_path]);
            if (cleanupError)
              console.error("Could not remove the replaced public photo.", cleanupError);
          }
          const { error: removePhotoDraftError } = await supabase
            .from("gallery_photo_drafts")
            .delete()
            .eq("photo_id", photo.id);
          if (removePhotoDraftError) throw removePhotoDraftError;
        }
      } else {
        const { error: hideAlbumError } = await supabase
          .from("gallery_albums")
          .update({ is_published: false, updated_at: new Date().toISOString() })
          .eq("id", album.id);
        if (hideAlbumError) throw hideAlbumError;

        for (const photo of albumPhotos) {
          if (!photo.is_published || !photo.storage_path) continue;
          let privatePath = photo.draft_storage_path;
          if (!privatePath) {
            const { data: file, error: downloadError } = await supabase.storage
              .from("site-images")
              .download(photo.storage_path);
            if (downloadError) throw downloadError;
            privatePath = `${album.id}/${generateId()}-${safeFileName(photo.title)}`;
            const { error: uploadError } = await supabase.storage
              .from("site-image-drafts")
              .upload(privatePath, file, { contentType: file.type, upsert: false });
            if (uploadError)
              throw new Error(`Supabase Storage upload failed: ${uploadError.message}`);
          }
          const { data: signed, error: signedError } = await supabase.storage
            .from("site-image-drafts")
            .createSignedUrl(privatePath, 60 * 60);
          if (signedError) throw signedError;
          const { error: draftSaveError } = await supabase.from("gallery_photo_drafts").upsert(
            {
              photo_id: photo.id,
              title: photo.title,
              description: photo.description,
              storage_path: privatePath,
            },
            { onConflict: "photo_id" },
          );
          if (draftSaveError) throw draftSaveError;
          const { error: photoError } = await supabase
            .from("gallery_photos")
            .update({
              url: signed.signedUrl,
              storage_path: privatePath,
              is_published: false,
            })
            .eq("id", photo.id);
          if (photoError) throw photoError;
          const { error: cleanupError } = await supabase.storage
            .from("site-images")
            .remove([photo.storage_path]);
          if (cleanupError)
            console.error("Could not remove the unpublished public photo.", cleanupError);
        }
        const { error: photosError } = await supabase
          .from("gallery_photos")
          .update({ is_published: false })
          .eq("album_id", album.id);
        if (photosError) throw photosError;
      }
      const { error: albumError } = await supabase
        .from("gallery_albums")
        .update({
          ...(published
            ? {
                title: album.title,
                description: album.description,
                event_date: album.event_date,
              }
            : {}),
          is_published: published,
          updated_at: new Date().toISOString(),
        })
        .eq("id", album.id);
      if (albumError) throw albumError;
      if (published) {
        const { error: removeDraftError } = await supabase
          .from("gallery_album_drafts")
          .delete()
          .eq("album_id", album.id);
        if (removeDraftError) throw removeDraftError;
      } else {
        const { error: saveDraftError } = await supabase.from("gallery_album_drafts").upsert(
          {
            album_id: album.id,
            title: album.title,
            description: album.description,
            event_date: album.event_date,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "album_id" },
        );
        if (saveDraftError) throw saveDraftError;
      }
      setMessage(published ? "Album published." : "Album unpublished.");
      await load();
    } catch (publishError) {
      setError(publishError instanceof Error ? publishError.message : "Unable to publish album.");
    } finally {
      setBusy(false);
    }
  };

  const saveAlbum = async (album: ManagedAlbum) => {
    const { error: updateError } = await supabase.from("gallery_album_drafts").upsert(
      {
        album_id: album.id,
        title: album.title,
        description: album.description,
        event_date: album.event_date,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "album_id" },
    );
    if (updateError) setError(updateError.message);
    else {
      setMessage("Album details saved.");
      await load();
    }
  };

  const deleteAlbum = async (album: Album) => {
    if (!window.confirm(`Permanently delete the “${album.title}” album and all its photographs?`))
      return;
    setBusy(true);
    setError(null);
    try {
      const albumPhotos = photos.filter((photo) => photo.album_id === album.id);
      const { error: photoError } = await supabase
        .from("gallery_photos")
        .delete()
        .eq("album_id", album.id);
      if (photoError) throw photoError;
      const { error: albumError } = await supabase
        .from("gallery_albums")
        .delete()
        .eq("id", album.id);
      if (albumError) throw albumError;
      const privatePaths = [
        ...new Set(
          albumPhotos.flatMap((photo) => [
            ...(!photo.is_published && photo.storage_path ? [photo.storage_path] : []),
            ...(photo.draft_storage_path ? [photo.draft_storage_path] : []),
          ]),
        ),
      ];
      const publicPaths = albumPhotos
        .filter((photo) => photo.is_published && photo.storage_path)
        .map((photo) => photo.storage_path as string);
      if (privatePaths.length) {
        const { error: storageError } = await supabase.storage
          .from("site-image-drafts")
          .remove(privatePaths);
        if (storageError)
          throw new Error(`Supabase Storage operation failed: ${storageError.message}`);
      }
      if (publicPaths.length) {
        const { error: storageError } = await supabase.storage
          .from("site-images")
          .remove(publicPaths);
        if (storageError)
          throw new Error(`Supabase Storage operation failed: ${storageError.message}`);
      }
      if (selectedAlbum === album.id) setSelectedAlbum("");
      setMessage("Album deleted.");
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete album.");
    } finally {
      setBusy(false);
    }
  };

  const deletePhoto = async (photo: ManagedPhoto) => {
    if (!window.confirm(`Delete “${photo.title}” from this album?`)) return;
    const { error: deleteError } = await supabase
      .from("gallery_photos")
      .delete()
      .eq("id", photo.id);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    if (photo.draft_storage_path) {
      const { error: storageError } = await supabase.storage
        .from("site-image-drafts")
        .remove([photo.draft_storage_path]);
      if (storageError) {
        setError(
          `Photo record deleted, but its draft storage file could not be removed: ${storageError.message}`,
        );
        return;
      }
    }
    if (
      photo.storage_path &&
      (photo.is_published || photo.storage_path !== photo.draft_storage_path)
    ) {
      const { error: storageError } = await supabase.storage
        .from(photo.is_published ? "site-images" : "site-image-drafts")
        .remove([photo.storage_path]);
      if (storageError) {
        setError(
          `Photo record deleted, but its storage file could not be removed: ${storageError.message}`,
        );
        return;
      }
    }
    setMessage("Photograph deleted.");
    await load();
  };

  const replacePhoto = async (photo: ManagedPhoto, file: File) => {
    if (!IMAGE_TYPES.has(file.type) || file.size > MAX_IMAGE_SIZE) {
      setError("Choose a JPEG, PNG, WebP or AVIF image up to 10 MB.");
      return;
    }
    setBusy(true);
    setError(null);
    const draftPath = `${photo.album_id ?? "gallery"}/${generateId()}-${safeFileName(file.name)}`;
    try {
      const { error: uploadError } = await supabase.storage
        .from("site-image-drafts")
        .upload(draftPath, file, { contentType: file.type, upsert: false });
      if (uploadError) throw new Error(`Supabase Storage upload failed: ${uploadError.message}`);
      const { data: signed, error: signedError } = await supabase.storage
        .from("site-image-drafts")
        .createSignedUrl(draftPath, 60 * 60);
      if (signedError) throw signedError;

      const photoTitle = file.name.replace(/\.[^.]+$/, "");
      const { error: draftError } = await supabase.from("gallery_photo_drafts").upsert(
        {
          photo_id: photo.id,
          title: photoTitle,
          description: photo.description,
          storage_path: draftPath,
        },
        { onConflict: "photo_id" },
      );
      if (draftError) throw draftError;

      if (!photo.is_published) {
        const { error: updateError } = await supabase
          .from("gallery_photos")
          .update({ url: signed.signedUrl, storage_path: draftPath })
          .eq("id", photo.id);
        if (updateError) throw updateError;
      }

      if (photo.draft_storage_path) {
        const { error: cleanupError } = await supabase.storage
          .from("site-image-drafts")
          .remove([photo.draft_storage_path]);
        if (cleanupError) console.error("Could not remove the replaced draft photo.", cleanupError);
      }
      setMessage("Replacement saved privately. Publish the album to show it on the website.");
      await load();
    } catch (replaceError) {
      setError(
        replaceError instanceof Error ? replaceError.message : "Unable to replace photograph.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="container-page py-8 md:py-10">
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          Owner workspace
        </p>
        <h2 className="mt-2 font-serif text-3xl font-semibold text-[#4f1920]">
          Gallery and events
        </h2>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Create event albums, add multiple photographs and publish them when they are ready.
          Unpublished photos stay in private storage.
        </p>
      </header>

      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="mb-4 text-sm font-medium text-secondary">
          {message}
        </p>
      )}

      <section className="mb-8 rounded-2xl border border-[#e3d8c5] bg-[#fffdf8] p-5 md:p-7">
        <h3 className="font-serif text-xl font-semibold text-[#4f1920]">Create event album</h3>
        <form
          onSubmit={(event) => void createAlbum(event)}
          className="mt-4 grid gap-3 md:grid-cols-2"
        >
          <input
            required
            maxLength={120}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Event or album name"
            className="rounded-md border border-border bg-white px-3 py-2 text-sm"
          />
          <input
            type="date"
            value={eventDate}
            onChange={(event) => setEventDate(event.target.value)}
            className="rounded-md border border-border bg-white px-3 py-2 text-sm"
          />
          <textarea
            maxLength={1000}
            rows={3}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Event description"
            className="rounded-md border border-border bg-white px-3 py-2 text-sm md:col-span-2"
          />
          <button
            disabled={busy}
            className="w-fit rounded-md bg-[#59151f] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            Create draft album
          </button>
        </form>
      </section>

      <section className="mb-8 rounded-2xl border border-[#e3d8c5] bg-[#fffdf8] p-5 md:p-7">
        <h3 className="font-serif text-xl font-semibold text-[#4f1920]">Add photographs</h3>
        <form onSubmit={(event) => void uploadPhotos(event)} className="mt-4 grid gap-4">
          <label className="grid gap-2 text-sm font-medium">
            Select album
            <select
              value={selectedAlbum}
              onChange={(event) => setSelectedAlbum(event.target.value)}
              className="rounded-md border border-border bg-white px-3 py-2"
            >
              <option value="">Choose an album</option>
              {albums.map((album) => (
                <option key={album.id} value={album.id}>
                  {album.title}
                </option>
              ))}
            </select>
          </label>
          <label
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              validateFiles(event.dataTransfer.files);
            }}
            className="grid min-h-32 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-[#b99479] bg-white p-5 text-center text-sm text-muted-foreground"
          >
            Drop photos here or click to browse (JPEG, PNG, WebP or AVIF; up to 10 MB each)
            <input
              type="file"
              accept="image/avif,image/jpeg,image/png,image/webp"
              multiple
              className="sr-only"
              onChange={(event) => validateFiles(event.target.files ?? [])}
            />
          </label>
          {previews.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {previews.map((url, index) => (
                <img
                  key={url}
                  src={url}
                  alt={`Selected photo ${index + 1} preview`}
                  className="aspect-square w-full rounded-lg border object-cover"
                />
              ))}
            </div>
          )}
          <button
            disabled={busy || files.length === 0}
            className="w-fit rounded-md bg-[#59151f] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            {busy
              ? "Uploading…"
              : `Upload ${files.length || ""} photo${files.length === 1 ? "" : "s"} privately`}
          </button>
        </form>
      </section>

      <section className="space-y-5">
        {albums.map((album) => {
          const albumPhotos = photos.filter((photo) => photo.album_id === album.id);
          return (
            <article
              key={album.id}
              className="rounded-2xl border border-[#e3d8c5] bg-[#fffdf8] p-5 shadow-sm md:p-7"
            >
              <div className="grid gap-3 md:grid-cols-[1fr_auto]">
                <div className="grid gap-3 md:grid-cols-2">
                  <input
                    aria-label="Album title"
                    value={album.title}
                    onChange={(event) =>
                      setAlbums((current) =>
                        current.map((item) =>
                          item.id === album.id ? { ...item, title: event.target.value } : item,
                        ),
                      )
                    }
                    className="rounded-md border border-border bg-white px-3 py-2 text-sm font-semibold"
                  />
                  <input
                    aria-label="Event date"
                    type="date"
                    value={album.event_date ?? ""}
                    onChange={(event) =>
                      setAlbums((current) =>
                        current.map((item) =>
                          item.id === album.id
                            ? { ...item, event_date: event.target.value || null }
                            : item,
                        ),
                      )
                    }
                    className="rounded-md border border-border bg-white px-3 py-2 text-sm"
                  />
                  <textarea
                    aria-label="Album description"
                    rows={2}
                    value={album.description}
                    onChange={(event) =>
                      setAlbums((current) =>
                        current.map((item) =>
                          item.id === album.id
                            ? { ...item, description: event.target.value }
                            : item,
                        ),
                      )
                    }
                    className="rounded-md border border-border bg-white px-3 py-2 text-sm md:col-span-2"
                  />
                </div>
                <div className="flex flex-wrap items-start gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void saveAlbum(album)}
                    className="rounded-md border border-border px-3 py-2 text-sm"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void publishAlbum(album, true)}
                    className="rounded-md bg-[#59151f] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {album.is_published ? "Publish changes" : "Publish"}
                  </button>
                  {album.is_published && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void publishAlbum(album, false)}
                      className="rounded-md border border-border px-3 py-2 text-sm"
                    >
                      Unpublish
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void deleteAlbum(album)}
                    className="rounded-md border border-destructive/40 px-3 py-2 text-sm text-destructive"
                  >
                    Delete
                  </button>
                </div>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {album.is_published ? "Public" : "Draft"} · {albumPhotos.length} photographs
              </p>
              {albumPhotos.length > 0 && (
                <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {albumPhotos.map((photo) => (
                    <div key={photo.id} className="rounded-xl border border-border bg-white p-3">
                      <img
                        src={photo.url}
                        alt={photo.title}
                        className="aspect-[4/3] w-full rounded-lg bg-[#f7f1e5] object-cover"
                      />
                      <input
                        aria-label="Photo title"
                        defaultValue={photo.title}
                        onBlur={(event) => {
                          if (event.target.value === photo.title) return;
                          void supabase
                            .from("gallery_photo_drafts")
                            .upsert(
                              {
                                photo_id: photo.id,
                                title: event.target.value,
                                description: photo.description,
                              },
                              { onConflict: "photo_id" },
                            )
                            .then(({ error: updateError }) =>
                              updateError ? setError(updateError.message) : void load(),
                            );
                        }}
                        className="mt-3 w-full rounded border border-border px-2 py-1.5 text-sm font-medium"
                      />
                      <textarea
                        aria-label="Photo description"
                        defaultValue={photo.description}
                        onBlur={(event) => {
                          if (event.target.value === photo.description) return;
                          void supabase
                            .from("gallery_photo_drafts")
                            .upsert(
                              {
                                photo_id: photo.id,
                                title: photo.title,
                                description: event.target.value,
                              },
                              { onConflict: "photo_id" },
                            )
                            .then(({ error: updateError }) =>
                              updateError ? setError(updateError.message) : void load(),
                            );
                        }}
                        rows={2}
                        className="mt-2 w-full rounded border border-border px-2 py-1.5 text-sm"
                      />
                      <p className="mt-1 text-xs text-muted-foreground">
                        {photo.is_published ? "Published" : "Private draft"}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <label className="cursor-pointer rounded border border-border px-2.5 py-1.5 text-xs">
                          Replace
                          <input
                            type="file"
                            accept="image/avif,image/jpeg,image/png,image/webp"
                            className="sr-only"
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              if (file) void replacePhoto(photo, file);
                              event.currentTarget.value = "";
                            }}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => void deletePhoto(photo)}
                          className="rounded border border-destructive/40 px-2.5 py-1.5 text-xs text-destructive"
                        >
                          Delete photo
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </section>
    </main>
  );
}

function safeFileName(name: string) {
  return name.replace(/[^\w.-]+/g, "_").slice(0, 120) || "photo";
}
