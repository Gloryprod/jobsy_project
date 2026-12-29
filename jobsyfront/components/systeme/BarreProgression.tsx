import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

type Props = {
  /** Ce que mesure la barre, lu aussi par les lecteurs d'écran : « Vers le rang C ». */
  libelle: string;
  valeur: number;
  min?: number;
  max: number;
  /** Valeur d'où la barre part quand elle apparaît (zéro par défaut) : l'état d'avant, dans une scène. */
  depuis?: number;
  /** Texte affiché à droite, par exemple « 460 / 800 XP ». */
  detail?: string;
  className?: string;
};

export function BarreProgression({ libelle, valeur, min = 0, max, depuis, detail, className }: Props) {
  const etendue = max - min;
  const borne = Math.min(max, Math.max(min, valeur));
  const ratio = etendue > 0 ? (borne - min) / etendue : 1;
  const depart = depuis !== undefined && etendue > 0 ? (Math.min(borne, Math.max(min, depuis)) - min) / etendue : 0;

  return (
    <div className={cn("grid gap-1.5", className)}>
      <div className="flex justify-between gap-3 text-sm text-systeme-attenue">
        <span>{libelle}</span>
        {detail && <b className="shrink-0 font-semibold whitespace-nowrap text-systeme-texte tabular-nums">{detail}</b>}
      </div>
      <div
        role="progressbar"
        aria-label={libelle}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={borne}
        aria-valuetext={detail}
        className="h-2.5 overflow-hidden rounded-[2px] border border-systeme-lueur/35 bg-systeme-lueur/12"
      >
        {/* Grammaire (lot A2) : la barre se remplit en 600 ms, tête lumineuse en avant (systeme-remplissage, globals.css).
            translate plutôt que width : l'animation ne recalcule pas la mise en page */}
        <div
          className="systeme-remplissage relative h-full w-full bg-[linear-gradient(90deg,var(--color-systeme-lueur),#B5F0FF)] shadow-[0_0_12px_var(--color-systeme-lueur)]"
          style={{ "--ratio": ratio, "--depart": depart } as CSSProperties}
        >
          {ratio > 0 && <span aria-hidden="true" className="absolute inset-y-0 right-0 w-2 bg-white shadow-[0_0_10px_4px_#fff]" />}
        </div>
      </div>
    </div>
  );
}
