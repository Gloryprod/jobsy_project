"use client";

import type { Ref } from "react";
import { Coche, LienSysteme, LignesValeurs, PortailMini, useScene } from "@/components/systeme";
import { formaterFcfa } from "@/lib/formats";
import type { MissionEpreuve } from "./types";

/** Fin de l'épreuve : seulement ce que le système fait vraiment ensuite (aucun délai promis). */
export function FinEpreuve({ mission, titreRef }: { mission: MissionEpreuve; titreRef: Ref<HTMLHeadingElement> }) {
  // Grand moment (lot A4) : la fenêtre de candidature est aspirée dans un petit portail, qui se referme sur une coche
  const [ref, enScene] = useScene<HTMLDivElement>(true, "portail");

  return (
    <div ref={ref} data-scene={enScene || undefined} className="grid gap-4">
      <h2 ref={titreRef} tabIndex={-1} className="font-systeme text-xl font-bold text-systeme-or focus:outline-none">
        Candidature envoyée
      </h2>
      <div aria-hidden="true" className="relative grid h-32 place-items-center">
        <PortailMini couleur="var(--color-systeme-or)" className="systeme-portail">
          <Coche className="size-12" />
        </PortailMini>
        <span className="systeme-aspiration absolute inset-0 grid content-center gap-2.5 rounded-[4px] border border-systeme-lueur bg-systeme-panneau px-6 shadow-[0_0_28px_rgba(86,216,255,0.28)]">
          <span className="h-2 w-1/3 rounded-full bg-systeme-lueur/70" />
          <span className="h-2 w-full rounded-full bg-systeme-lueur/25" />
          <span className="h-2 w-4/5 rounded-full bg-systeme-lueur/25" />
        </span>
      </div>
      <div className="grid gap-2 text-systeme-attenue">
        <p>
          Ta candidature pour « <strong className="text-systeme-texte">{mission.title}</strong> » est envoyée. L&apos;IA note tes réponses, puis
          l&apos;entreprise examine les candidatures.
        </p>
        <p>Si elle te retient, tu reçois une offre par e-mail et dans tes notifications, avec un délai pour l&apos;accepter.</p>
      </div>
      <LignesValeurs
        lignes={[
          { libelle: "Récompense si la mission est validée", valeur: formaterFcfa(mission.reward) ?? "Non précisée", ton: "or" },
          { libelle: "Expérience", valeur: "+250 XP", ton: "or" },
        ]}
      />
      <div className="flex flex-wrap gap-3">
        <LienSysteme href="/dashboard/candidats">Voir mon QG</LienSysteme>
        <LienSysteme href="/dashboard/candidats/missions" variante="contour">
          Retour aux missions
        </LienSysteme>
      </div>
    </div>
  );
}
