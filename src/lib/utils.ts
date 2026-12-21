import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getAcademicSession(date = new Date()) {
  const year = date.getFullYear();
  const next = String(year + 1).slice(2);
  return `${year}–${next}`;
}
