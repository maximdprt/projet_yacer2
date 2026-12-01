import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Assemble des classes Tailwind ; en cas de conflit, la dernière gagne (« px-2 » puis « px-4 » → « px-4 »). */
export function cn(...classes: ClassValue[]) {
  return twMerge(clsx(classes));
}
