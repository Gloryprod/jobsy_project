"use client";

import { Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";
import { jouer, reglerSon, useSonActif } from "@/lib/son";

/**
 * Bouton « Son du Système » (D54) : coupé par défaut, le choix est gardé sur l'appareil. Pour un fond sombre.
 * libelleVisible : en ligne de menu (panneau « Plus »), le libellé s'affiche à côté de l'icône.
 */
export function BoutonSon({ className, libelleVisible = false }: { className?: string; libelleVisible?: boolean }) {
  const actif = useSonActif();
  const Icone = actif ? Volume2 : VolumeX;

  return (
    <button
      type="button"
      aria-pressed={actif}
      onClick={() => {
        reglerSon(!actif);
        // Le son qui confirme l'activation : il ne joue que si le son vient d'être activé
        jouer("fenetre");
      }}
      className={cn(
        "inline-flex cursor-pointer items-center rounded-lg text-systeme-attenue transition-colors duration-(--duree-etat)",
        libelleVisible ? "min-h-11 gap-3 px-3 text-sm font-semibold" : "size-11 justify-center",
        "hover:bg-white/10 hover:text-systeme-texte aria-pressed:text-systeme-lueur motion-reduce:transition-none",
        "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-systeme-lueur",
        className,
      )}
    >
      <Icone aria-hidden="true" className={libelleVisible ? "size-4 shrink-0" : "size-5"} />
      <span className={libelleVisible ? undefined : "sr-only"}>Son du Système</span>
    </button>
  );
}
