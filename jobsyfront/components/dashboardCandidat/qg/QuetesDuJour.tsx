"use client";

import { useEffect, useState } from "react";
import { AnnonceScene, Coche, Echeance, FenetreSysteme, LienSysteme, useScene } from "@/components/systeme";
import { lireVu, noterVu } from "@/lib/dejaVu";
import { queteAccomplie, type DonneesQuetes, type Quete } from "./quetes";

type Props = {
  candidatId: number;
  /** Les prochaines actions réelles, dans l'ordre de priorité. null pendant le calcul. */
  quetes: Quete[] | null;
  donnees: DonneesQuetes;
};

export function QuetesDuJour({ candidatId, quetes, donnees }: Props) {
  // Grand moment (lot A4) : une quête de la visite précédente, faite depuis, se coche et s'éteint en or, une seule fois
  const [precedentes] = useState(() => lireVu<Pick<Quete, "id" | "titre">[]>("quetes", candidatId) ?? []);
  useEffect(() => {
    if (quetes) noterVu("quetes", candidatId, quetes.map(({ id, titre }) => ({ id, titre })));
  }, [quetes, candidatId]);
  const accomplies = quetes ? precedentes.filter((q) => queteAccomplie(q.id, donnees)) : [];
  const [ref, enScene] = useScene<HTMLDivElement>(accomplies.length > 0, "clic");

  return (
    <FenetreSysteme ref={ref} data-scene={enScene} etiquette="Système" titre="Quêtes du jour" niveauTitre={2}>
      {accomplies.length > 0 && (
        <>
          <AnnonceScene texte={`Quête accomplie : ${accomplies.map((q) => q.titre).join(", ")}.`} />
          <ul className="grid gap-3">
            {accomplies.map((quete) => (
              <li key={quete.id} className="systeme-quete flex items-center gap-3 rounded-[3px] border border-systeme-or/40 p-3.5 opacity-80">
                <Coche className="size-6" />
                <div className="min-w-0">
                  <p className="font-systeme leading-snug font-bold text-balance text-systeme-or">{quete.titre}</p>
                  <p className="text-sm text-systeme-attenue">Quête accomplie</p>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {quetes === null ? (
        <div className="grid gap-3">
          <p className="text-systeme-attenue" aria-live="polite">
            Le Système prépare tes quêtes…
          </p>
          {/* Places réservées : la fenêtre garde à peu près sa hauteur à l'arrivée des quêtes, le bas de la page ne saute pas */}
          {[0, 1].map((i) => (
            <div key={i} aria-hidden="true" className="h-40 systeme-squelette rounded-[3px] border border-systeme-lueur/15 bg-systeme-nuit/60" />
          ))}
        </div>
      ) : (
        <ol className="grid gap-3">
          {quetes.map((quete) => (
            <li key={quete.id} className="grid gap-2 rounded-[3px] border border-systeme-lueur/25 bg-systeme-nuit/60 p-3.5">
              <h3 className="font-systeme text-lg leading-snug font-bold text-balance">{quete.titre}</h3>
              <p className="text-sm text-systeme-attenue">{quete.detail}</p>
              {quete.recompense && (
                <p className="text-sm">
                  <span className="text-systeme-attenue">Récompense : </span>
                  <strong className="text-systeme-or">{quete.recompense}</strong>
                </p>
              )}
              {quete.echeance && <Echeance date={quete.echeance} className="text-sm font-semibold text-systeme-alerte" />}
              <LienSysteme href={quete.lien} className="justify-self-start">
                {quete.action}
              </LienSysteme>
            </li>
          ))}
        </ol>
      )}
    </FenetreSysteme>
  );
}
