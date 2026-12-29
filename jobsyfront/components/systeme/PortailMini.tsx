import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = {
  /** Couleur de l'anneau (rang du portail) ; par défaut, la lueur du Système */
  couleur?: string;
  className?: string;
  children?: ReactNode;
};

/** Un petit portail en deux dimensions, pour les grands moments. Décoratif : le texte voisin dit la même chose. */
export function PortailMini({ couleur = "var(--color-systeme-lueur)", className, children }: Props) {
  return (
    <span
      aria-hidden="true"
      className={cn("relative grid size-24 shrink-0 place-items-center rounded-full border-2", className)}
      style={{
        borderColor: couleur,
        backgroundImage: `radial-gradient(circle, color-mix(in srgb, ${couleur} 45%, transparent), transparent 70%)`,
        boxShadow: `0 0 18px ${couleur}, inset 0 0 14px ${couleur}`,
      }}
    >
      {children}
    </span>
  );
}
