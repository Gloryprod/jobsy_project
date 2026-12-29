import { cn } from "@/lib/utils";

// Le contour dentelé : 16 dents, calculées une fois
const CONTOUR = Array.from({ length: 32 }, (_, i) => {
  const rayon = i % 2 ? 43 : 48;
  const angle = (i * Math.PI) / 16;
  return `${(50 + rayon * Math.cos(angle)).toFixed(1)},${(50 + rayon * Math.sin(angle)).toFixed(1)}`;
}).join(" ");

function Dessin() {
  return (
    <svg viewBox="0 0 100 100" className="size-full">
      <polygon points={CONTOUR} fill="#1B1E33" stroke="var(--color-systeme-or)" strokeWidth="3" strokeLinejoin="round" />
      <polygon points="50,20 76,35 76,65 50,80 24,65 24,35" fill="none" stroke="var(--color-systeme-or)" strokeWidth="2.5" />
      <path d="M37 51l9 9 17-19" fill="none" stroke="var(--color-systeme-or)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Le sceau du Système : posé (invitation acceptée, certificat, séquestre) ou brisé (récompense versée). Décoratif, le texte
 * voisin dit la même chose. Sous [data-scene], il s'imprime ou se brise (globals.css).
 */
export function SceauSysteme({ brise = false, className }: { brise?: boolean; className?: string }) {
  if (!brise) {
    return (
      <span aria-hidden="true" className={cn("systeme-sceau relative block size-16 shrink-0", className)}>
        <Dessin />
      </span>
    );
  }
  return (
    <span aria-hidden="true" className={cn("systeme-sceau-brise relative block size-16 shrink-0", className)}>
      <span className="absolute inset-0 -translate-x-1 -rotate-8 opacity-60 [clip-path:polygon(0_0,56%_0,44%_32%,58%_54%,42%_76%,52%_100%,0_100%)]">
        <Dessin />
      </span>
      <span className="absolute inset-0 translate-x-1 rotate-8 opacity-60 [clip-path:polygon(56%_0,100%_0,100%_100%,52%_100%,42%_76%,58%_54%,44%_32%)]">
        <Dessin />
      </span>
    </span>
  );
}
