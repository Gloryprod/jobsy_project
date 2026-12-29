"use client";

import { useState, type ReactNode } from "react";
import { BarreProgression, BoutonSysteme, ChiffreSysteme, Coche, EmblemeRang, FenetreSysteme, PortailMini, SceauSysteme, useScene } from "@/components/systeme";
import type { NomSon } from "@/lib/son";

function Moment({ etiquette, son, contenu }: { etiquette: string; son: NomSon; contenu: (enScene: boolean) => ReactNode }) {
  const [essai, setEssai] = useState(0);
  return (
    <FenetreSysteme etiquette={etiquette} balayage={false}>
      <Scene key={essai} active={essai > 0} son={son} contenu={contenu} />
      <BoutonSysteme variante="contour" onClick={() => setEssai((n) => n + 1)} className="justify-self-start" aria-label={`Jouer : ${etiquette}`}>
        Jouer
      </BoutonSysteme>
    </FenetreSysteme>
  );
}

function Scene({ active, son, contenu }: { active: boolean; son: NomSon; contenu: (enScene: boolean) => ReactNode }) {
  const [ref, enScene] = useScene<HTMLDivElement>(active, son);
  return (
    <div ref={ref} data-scene={enScene || undefined} className="grid min-h-28 content-center justify-items-center gap-3">
      {contenu(enScene)}
    </div>
  );
}

/** Catalogue : les briques des grands moments (lot A4), à rejouer. */
export function ExempleMoments() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      <Moment etiquette="Emblème forgé" son="rang" contenu={() => <EmblemeRang rang="B" taille="lg" forge />} />
      <Moment etiquette="Sceau posé" son="sceau" contenu={() => <SceauSysteme className="size-20" />} />
      <Moment etiquette="Sceau brisé" son="versement" contenu={() => <SceauSysteme brise className="size-20" />} />
      <Moment
        etiquette="Portail"
        son="portail"
        contenu={() => (
          <div className="relative grid h-28 w-full place-items-center">
            <PortailMini couleur="var(--color-systeme-or)" className="systeme-portail">
              <Coche className="size-12" />
            </PortailMini>
            <span aria-hidden="true" className="systeme-aspiration absolute inset-0 rounded-[4px] border border-systeme-lueur bg-systeme-panneau" />
          </div>
        )}
      />
      <Moment
        etiquette="Gain d'expérience"
        son="recompense"
        contenu={(enScene) => (
          <>
            <BarreProgression key={String(enScene)} className="w-full" libelle="Vers le rang C" valeur={550} min={300} max={800} depuis={enScene ? 300 : 550} detail="550 XP sur 800 XP" />
            <p className="systeme-montee font-systeme text-2xl font-bold text-systeme-or">+250 XP</p>
          </>
        )}
      />
      <Moment
        etiquette="Solde qui monte"
        son="versement"
        contenu={(enScene) => (
          <p className="font-systeme text-2xl font-bold text-systeme-or tabular-nums">
            {enScene ? <ChiffreSysteme valeur={45000} depuis={0} delai={300} /> : (45000).toLocaleString("fr-FR")} FCFA
          </p>
        )}
      />
    </div>
  );
}
