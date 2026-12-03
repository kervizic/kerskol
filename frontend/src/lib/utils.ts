import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Compose des classes CSS (convention shadcn/ui) : clsx pour les conditions,
 * tailwind-merge pour que la derniere classe Tailwind l'emporte en cas de
 * conflit (ex. cn("p-2", props.className) avec className="p-4" -> "p-4").
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
