import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getImageForSlot } from "@/lib/imageManager";

export function useWebsiteContent(contentKey: string, fallback: string): string {
  const [value, setValue] = useState(fallback);

  useEffect(() => {
    let active = true;
    supabase
      .from("website_content")
      .select("published_value")
      .eq("content_key", contentKey)
      .eq("is_published", true)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          if (import.meta.env.DEV)
            console.warn(`Unable to load public content "${contentKey}"; using fallback.`, error);
          return;
        }
        if (data) setValue(data.published_value);
      })
      .catch((error: unknown) => {
        if (active && import.meta.env.DEV)
          console.warn(`Unable to load public content "${contentKey}"; using fallback.`, error);
      });

    return () => {
      active = false;
    };
  }, [contentKey]);

  return value;
}

export function useSiteImage(slotKey: string, fallback = "/images/campus.svg"): string {
  const [image, setImage] = useState(fallback);

  useEffect(() => {
    let active = true;
    getImageForSlot(slotKey)
      .then((url) => {
        if (active && url) setImage(url);
      })
      .catch((error: unknown) => {
        if (active && import.meta.env.DEV)
          console.warn(
            `Unable to load public image "${slotKey}"; using the local fallback.`,
            error,
          );
      });
    return () => {
      active = false;
    };
  }, [slotKey]);

  return image;
}
