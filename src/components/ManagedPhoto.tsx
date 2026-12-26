import { useState } from "react";
import { useSiteImage } from "@/lib/publicSiteContent";

const placeholderBySlot: Record<string, string> = {
  about_school: "/images/about-story.webp",
  teachers_faculty: "/images/faculty-placeholder.svg",
  academic_classroom: "/images/academics-classroom-placeholder.svg",
  cultural_events: "/images/activities-placeholder.svg",
  annual_functions: "/images/activities-placeholder.svg",
  student_activities: "/images/activities-placeholder.svg",
  school_building: "/images/infrastructure-placeholder.svg",
  classrooms: "/images/academics-classroom-placeholder.svg",
  science_laboratory: "/images/infrastructure-placeholder.svg",
  school_library: "/images/infrastructure-placeholder.svg",
  sports_playground: "/images/activities-placeholder.svg",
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
    if (hidePlaceholder) return null;
    return (
      <img
        src={placeholder}
        alt={`${title} photo placeholder for Holy Faith School`}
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
