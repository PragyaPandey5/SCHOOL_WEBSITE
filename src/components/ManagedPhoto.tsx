import { useState } from "react";
import { useSiteImage } from "@/lib/publicSiteContent";

const placeholderBySlot: Record<string, string> = {
  about_school: "/images/about-story.webp",
  teachers_faculty: "/images/school-photo-04.webp",
  academic_classroom: "/images/school-photo-01.webp",
  cultural_events: "/images/school-photo-01.webp",
  annual_functions: "/images/school-photo-01.webp",
  student_activities: "/images/school-photo-04.webp",
  school_building: "/images/school-photo-02.webp",
  classrooms: "/images/school-photo-01.webp",
  science_laboratory: "/images/school-photo-01.webp",
  school_library: "/images/school-photo-01.webp",
  sports_playground: "/images/school-photo-04.webp",
};

export function ManagedPhoto({
  slot,
  title,
  className = "",
  hidePlaceholder = false,
}: {
  slot: string;
  title: string;
  className?: string;
  hidePlaceholder?: boolean;
}) {
  const image = useSiteImage(slot, "");
  const [failed, setFailed] = useState(false);
  const placeholder = placeholderBySlot[slot] ?? "/images/school-photo-placeholder.svg";

  if (!image || failed) {
    if (hidePlaceholder && placeholder.endsWith("-placeholder.svg")) return null;
    return (
      <img
        src={placeholder}
        alt={`${title} at Holy Faith School`}
        width={1200}
        height={900}
        loading="lazy"
        className={`aspect-[4/3] w-full rounded-xl bg-[#f7f1e5] object-cover ${className}`}
      />
    );
  }

  return (
    <img
      src={image}
      alt={`${title} at Holy Faith School`}
      width={1200}
      height={900}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`aspect-[4/3] w-full rounded-xl bg-[#f7f1e5] object-cover ${className}`}
    />
  );
}
