"use client";

import { cn } from "@/lib/utils";
import { useIndicateur } from "./useIndicateur";

type Props<T extends string> = {
  options: readonly { valeur: T; libelle: string }[];
  valeur: T;
  onChange: (valeur: T) => void;
  className?: string;
};

/**
 * Pastilles de filtre (boutons à aria-pressed). Grammaire (lot A2) : l'indicateur glisse
 * vers le filtre choisi en 200 ms ; en mode réduit, il s'y place directement.
 */
export function FiltresSysteme<T extends string>({ options, valeur, onChange, className }: Props<T>) {
  const [groupe, indicateur] = useIndicateur<HTMLDivElement>("[aria-pressed=true]", valeur);

  return (
    <div ref={groupe} className={cn("relative flex flex-wrap gap-2", className)}>
      {indicateur && (
        <span
          aria-hidden="true"
          style={indicateur}
          className="absolute top-0 left-0 rounded-full bg-[#000080] transition-[translate,width,height] duration-(--duree-etat) ease-systeme motion-reduce:transition-none"
        />
      )}
      {options.map((option) => {
        const choisi = option.valeur === valeur;
        return (
          <button
            key={option.valeur}
            type="button"
            aria-pressed={choisi}
            onClick={() => onChange(option.valeur)}
            className={cn(
              "relative min-h-11 cursor-pointer rounded-full border px-4 text-sm font-bold transition-colors duration-(--duree-etat)",
              choisi ? "border-[#000080] text-white" : "border-slate-300 text-slate-700 hover:border-[#000080]",
              // Avant la première mesure, le fond vient du bouton lui-même
              choisi && !indicateur && "bg-[#000080]",
            )}
          >
            {option.libelle}
          </button>
        );
      })}
    </div>
  );
}
