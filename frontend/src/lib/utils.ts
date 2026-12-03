import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// The type-scale role utilities (see /docs/typography) are font sizes, but
// tailwind-merge can't know that for custom classes — by default anything
// text-<word> it doesn't recognize is treated as a text *color*, so
// cn("text-body", "text-muted-foreground") would silently drop the size.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        // <generated:type-scale>
        "text-display",
        "text-title",
        "text-subtitle",
        "text-body",
        "text-caption",
        "text-micro",
        "text-site-display",
        "text-site-title",
        "text-site-subtitle",
        "text-site-body",
        "text-site-caption",
        "text-site-micro",
        // </generated:type-scale>
      ],
    },
  },
});

/**
 * Compose des classes CSS (convention shadcn/ui, version @fluid) : clsx pour les
 * conditions, tailwind-merge pour que la derniere classe Tailwind l'emporte en
 * cas de conflit (cn("p-2", "p-4") -> "p-4"), en connaissant les roles
 * typographiques fluid (text-body, text-caption...) comme des TAILLES.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
