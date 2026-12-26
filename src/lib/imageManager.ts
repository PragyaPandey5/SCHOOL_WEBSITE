import { supabase } from "@/integrations/supabase/client";
import { generateId } from "@/lib/generateId";
import type { Tables } from "@/integrations/supabase/types";

export type SiteImage = Tables<"site_images">;

const PUBLIC_BUCKET = "site-images";
const DRAFT_BUCKET = "site-image-drafts";
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/avif", "image/jpeg", "image/png", "image/webp"]);

export type ImageMetadata = {
  title: string;
  description: string;
  section: string;
};

type ImageDraft = Tables<"site_image_drafts">;

function safeFileName(name: string) {
  return name.replace(/[^\w.-]+/g, "_").slice(0, 120) || "photo";
}

function draftRecord(
  image: SiteImage | null,
  draft: ImageDraft,
  imageUrl: string | null,
): SiteImage {
  const timestamp = draft.updated_at;
  return {
    id: image?.id ?? `draft-${draft.slot_key}`,
    slot_key: draft.slot_key,
    image_url: imageUrl,
    storage_path: draft.storage_path,
    file_name: draft.file_name ?? image?.file_name ?? null,
    title: draft.title,
    description: draft.description,
    section: draft.section,
    is_published: image?.is_published ?? false,
    created_at: image?.created_at ?? timestamp,
    updated_at: timestamp,
  };
}

async function getOwnerImageRecord(slotKey: string): Promise<SiteImage | null> {
  const [imageResult, draftResult] = await Promise.all([
    supabase.from("site_images").select("*").eq("slot_key", slotKey).maybeSingle(),
    supabase.from("site_image_drafts").select("*").eq("slot_key", slotKey).maybeSingle(),
  ]);
  if (imageResult.error) throw imageResult.error;
  if (draftResult.error) throw draftResult.error;
  const image = imageResult.data;
  const draft = draftResult.data;
  if (!draft) return image;

  let previewUrl = image?.image_url ?? null;
  if (draft.storage_path) {
    const { data, error } = await supabase.storage
      .from(DRAFT_BUCKET)
      .createSignedUrl(draft.storage_path, 60 * 60);
    if (error) throw error;
    previewUrl = data.signedUrl;
  }
  return draftRecord(image, draft, previewUrl);
}

export async function getImageForSlot(slotKey: string): Promise<string | null> {
  const { data, error } = await supabase
    .from("site_images")
    .select("image_url")
    .eq("slot_key", slotKey)
    .eq("is_published", true)
    .maybeSingle();
  if (error) throw error;
  return data?.image_url ?? null;
}

export async function getImageRecordForSlot(slotKey: string): Promise<SiteImage | null> {
  return getOwnerImageRecord(slotKey);
}

export async function listUploadedImages(): Promise<SiteImage[]> {
  const [imagesResult, draftsResult] = await Promise.all([
    supabase.from("site_images").select("*").order("created_at", { ascending: false }),
    supabase.from("site_image_drafts").select("*").order("updated_at", { ascending: false }),
  ]);
  if (imagesResult.error) throw imagesResult.error;
  if (draftsResult.error) throw draftsResult.error;

  const imagesBySlot = new Map(imagesResult.data.map((image) => [image.slot_key, image]));
  const draftsBySlot = new Map(draftsResult.data.map((draft) => [draft.slot_key, draft]));
  const slotKeys = new Set([...imagesBySlot.keys(), ...draftsBySlot.keys()]);
  const records = await Promise.all([...slotKeys].map((slotKey) => getOwnerImageRecord(slotKey)));
  return records.filter((record): record is SiteImage => record !== null);
}

export async function uploadImageForSlot(
  slotKey: string,
  file: File,
  metadata: ImageMetadata,
): Promise<{ success: boolean; url?: string; error?: string }> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return { success: false, error: "Choose a PNG, JPEG, WebP, or AVIF image." };
  }
  if (file.size > MAX_IMAGE_SIZE) {
    return { success: false, error: "File too large (max 10MB)." };
  }

  const { data: previousDraft, error: previousError } = await supabase
    .from("site_image_drafts")
    .select("*")
    .eq("slot_key", slotKey)
    .maybeSingle();
  if (previousError) return { success: false, error: previousError.message };

  const storagePath = `${slotKey}/${generateId()}-${safeFileName(file.name)}`;
  const { error: uploadError } = await supabase.storage
    .from(DRAFT_BUCKET)
    .upload(storagePath, file, {
      cacheControl: "3600",
      contentType: file.type,
      upsert: false,
    });
  if (uploadError)
    return { success: false, error: `Supabase Storage upload failed: ${uploadError.message}` };

  const { data: signed, error: signedError } = await supabase.storage
    .from(DRAFT_BUCKET)
    .createSignedUrl(storagePath, 60 * 60);
  if (signedError) {
    await supabase.storage.from(DRAFT_BUCKET).remove([storagePath]);
    return { success: false, error: signedError.message };
  }

  const { error: saveError } = await supabase.from("site_image_drafts").upsert(
    {
      slot_key: slotKey,
      storage_path: storagePath,
      file_name: file.name,
      title: metadata.title,
      description: metadata.description,
      section: metadata.section,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "slot_key" },
  );
  if (saveError) {
    await supabase.storage.from(DRAFT_BUCKET).remove([storagePath]);
    return { success: false, error: saveError.message };
  }

  if (previousDraft?.storage_path) {
    const { error } = await supabase.storage
      .from(DRAFT_BUCKET)
      .remove([previousDraft.storage_path]);
    if (error) {
      return {
        success: false,
        error: `New image saved as a draft, but the replaced draft file could not be removed: ${error.message}`,
      };
    }
  }
  return { success: true, url: signed.signedUrl };
}

export async function saveImageMetadata(slotKey: string, metadata: ImageMetadata): Promise<void> {
  const [draftResult, imageResult] = await Promise.all([
    supabase.from("site_image_drafts").select("*").eq("slot_key", slotKey).maybeSingle(),
    supabase.from("site_images").select("file_name").eq("slot_key", slotKey).maybeSingle(),
  ]);
  if (draftResult.error) throw draftResult.error;
  if (imageResult.error) throw imageResult.error;
  if (!draftResult.data && !imageResult.data) {
    throw new Error("Upload an image before saving its details.");
  }

  const { error } = await supabase.from("site_image_drafts").upsert(
    {
      slot_key: slotKey,
      storage_path: draftResult.data?.storage_path ?? null,
      file_name: draftResult.data?.file_name ?? imageResult.data?.file_name ?? null,
      title: metadata.title,
      description: metadata.description,
      section: metadata.section,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "slot_key" },
  );
  if (error) throw error;
}

export async function setImagePublished(slotKey: string, publish: boolean): Promise<void> {
  const [draftResult, imageResult] = await Promise.all([
    supabase.from("site_image_drafts").select("*").eq("slot_key", slotKey).maybeSingle(),
    supabase.from("site_images").select("*").eq("slot_key", slotKey).maybeSingle(),
  ]);
  if (draftResult.error) throw draftResult.error;
  if (imageResult.error) throw imageResult.error;
  const draft = draftResult.data;
  const image = imageResult.data;
  if (!publish && !image) throw new Error("This image is not currently published.");

  if (publish) {
    if (!draft && !image?.image_url) {
      throw new Error("Upload an image before publishing this section.");
    }

    let publicPath = image?.storage_path ?? null;
    let publicUrl = image?.image_url ?? null;
    if (draft?.storage_path) {
      const { data: file, error: downloadError } = await supabase.storage
        .from(DRAFT_BUCKET)
        .download(draft.storage_path);
      if (downloadError) throw downloadError;
      publicPath = `${slotKey}/${generateId()}-${safeFileName(draft.file_name ?? "photo")}`;
      const { error: uploadError } = await supabase.storage
        .from(PUBLIC_BUCKET)
        .upload(publicPath, file, { contentType: file.type, upsert: false });
      if (uploadError) throw new Error(`Supabase Storage upload failed: ${uploadError.message}`);
      publicUrl = supabase.storage.from(PUBLIC_BUCKET).getPublicUrl(publicPath).data.publicUrl;
    }
    if (!publicUrl) throw new Error("The image has no public URL.");

    const { error: updateError } = await supabase.from("site_images").upsert(
      {
        slot_key: slotKey,
        image_url: publicUrl,
        storage_path: publicPath,
        file_name: draft?.file_name ?? image?.file_name ?? null,
        title: draft?.title ?? image?.title ?? "",
        description: draft?.description ?? image?.description ?? "",
        section: draft?.section ?? image?.section ?? "Website",
        is_published: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "slot_key" },
    );
    if (updateError) {
      if (draft?.storage_path && publicPath) {
        await supabase.storage.from(PUBLIC_BUCKET).remove([publicPath]);
      }
      throw updateError;
    }

    if (draft?.storage_path) {
      const { error } = await supabase.storage.from(DRAFT_BUCKET).remove([draft.storage_path]);
      if (error) console.error("Could not remove the private image copy.", error);
    }
    if (image?.storage_path && image.storage_path !== publicPath) {
      const { error } = await supabase.storage.from(PUBLIC_BUCKET).remove([image.storage_path]);
      if (error) console.error("Could not remove the replaced public image.", error);
    }
    if (draft) {
      const { error } = await supabase.from("site_image_drafts").delete().eq("slot_key", slotKey);
      if (error) throw error;
    }
    return;
  }

  let nextDraft = draft;
  if (!draft?.storage_path && image?.storage_path) {
    const { data: file, error: downloadError } = await supabase.storage
      .from(PUBLIC_BUCKET)
      .download(image.storage_path);
    if (downloadError) throw downloadError;
    const privatePath = `${slotKey}/${generateId()}-${safeFileName(image.file_name ?? "photo")}`;
    const { error: uploadError } = await supabase.storage
      .from(DRAFT_BUCKET)
      .upload(privatePath, file, { contentType: file.type, upsert: false });
    if (uploadError) throw new Error(`Supabase Storage upload failed: ${uploadError.message}`);
    nextDraft = {
      slot_key: slotKey,
      storage_path: privatePath,
      file_name: draft?.file_name ?? image.file_name,
      title: draft?.title ?? image.title,
      description: draft?.description ?? image.description,
      section: draft?.section ?? image.section,
      updated_at: new Date().toISOString(),
    };
  }

  if (!nextDraft) {
    nextDraft = {
      slot_key: slotKey,
      storage_path: null,
      file_name: image?.file_name ?? null,
      title: image?.title ?? "",
      description: image?.description ?? "",
      section: image?.section ?? "Website",
      updated_at: new Date().toISOString(),
    };
  }
  const { error: saveError } = await supabase.from("site_image_drafts").upsert(nextDraft, {
    onConflict: "slot_key",
  });
  if (saveError) throw saveError;

  const { error: deleteRowError } = await supabase
    .from("site_images")
    .delete()
    .eq("slot_key", slotKey);
  if (deleteRowError) throw deleteRowError;
  if (image?.storage_path) {
    const { error } = await supabase.storage.from(PUBLIC_BUCKET).remove([image.storage_path]);
    if (error) console.error("Could not remove the unpublished public image.", error);
  }
}

export async function removeImageFromSlot(slotKey: string): Promise<void> {
  const [draftResult, imageResult] = await Promise.all([
    supabase.from("site_image_drafts").select("storage_path").eq("slot_key", slotKey).maybeSingle(),
    supabase.from("site_images").select("storage_path").eq("slot_key", slotKey).maybeSingle(),
  ]);
  if (draftResult.error) throw draftResult.error;
  if (imageResult.error) throw imageResult.error;

  const [draftDelete, imageDelete] = await Promise.all([
    supabase.from("site_image_drafts").delete().eq("slot_key", slotKey),
    supabase.from("site_images").delete().eq("slot_key", slotKey),
  ]);
  if (draftDelete.error) throw draftDelete.error;
  if (imageDelete.error) throw imageDelete.error;

  const [draftCleanup, publicCleanup] = await Promise.all([
    draftResult.data?.storage_path
      ? supabase.storage.from(DRAFT_BUCKET).remove([draftResult.data.storage_path])
      : Promise.resolve({ error: null }),
    imageResult.data?.storage_path
      ? supabase.storage.from(PUBLIC_BUCKET).remove([imageResult.data.storage_path])
      : Promise.resolve({ error: null }),
  ]);
  if (draftCleanup.error) throw draftCleanup.error;
  if (publicCleanup.error) throw publicCleanup.error;
}
