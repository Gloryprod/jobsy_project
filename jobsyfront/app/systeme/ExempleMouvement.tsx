"use client";

import { useState } from "react";
import { BoutonSon, BoutonSysteme, FenetreSysteme } from "@/components/systeme";
import { jouer, useSonActif, type NomSon } from "@/lib/son";
import { cn } from "@/lib/utils";

// Classes écrites en entier pour que Tailwind les trouve
const DUREES = [
  { nom: "Réflexe", usage: "appui, case cochée", jeton: "--duree-reflexe", classe: "duration-(--duree-reflexe)" },
  { nom: "État", usage: "onglet, filtre, survol", jeton: "--duree-etat", classe: "duration-(--duree-etat)" },
  { nom: "Fenêtre", usage: "fenêtre, menu, page", jeton: "--duree-fenetre", classe: "duration-(--duree-fenetre)" },
  { nom: "Scène", usage: "grand moment, une seule fois", jeton: "--duree-scene", classe: "duration-(--duree-scene)" },
];

const SONS: { nom: NomSon; libelle: string }[] = [
  { nom: "fenetre", libelle: "Fenêtre" },
  { nom: "portail", libelle: "Portail" },
  { nom: "recompense", libelle: "Récompense" },
  { nom: "rang", libelle: "Rang gagné" },
  { nom: "erreur", libelle: "Erreur" },
  { nom: "sceau", libelle: "Sceau" },
  { nom: "accord", libelle: "Accord montant" },
  { nom: "carillon", libelle: "Carillon court" },
  { nom: "versement", libelle: "Récompense versée" },
  { nom: "clic", libelle: "Quête accomplie" },
];

/** Catalogue : les durées du mouvement et les sons du Système (lot A0). */
export function ExempleMouvement() {
  const [joue, setJoue] = useState(false);
  const son = useSonActif();

  return (
    <div className="grid max-w-xl gap-4">
      <FenetreSysteme etiquette="Durées" balayage={false}>
        <ul className="grid gap-3">
          {DUREES.map((duree) => (
            <li key={duree.jeton} className="grid gap-1.5">
              <p className="text-sm">
                <strong>{duree.nom}</strong> : {duree.usage} <code className="text-systeme-attenue">{duree.jeton}</code>
              </p>
              <span className="block h-1.5 overflow-hidden rounded-full bg-white/10">
                <span
                  className={cn(
                    "block h-full origin-left bg-systeme-lueur transition-transform ease-systeme motion-reduce:transition-none",
                    duree.classe,
                    joue ? "scale-x-100" : "scale-x-0",
                  )}
                />
              </span>
            </li>
          ))}
        </ul>
        <BoutonSysteme variante="contour" onClick={() => setJoue((actuel) => !actuel)} className="justify-self-start">
          {joue ? "Revenir au début" : "Jouer les durées"}
        </BoutonSysteme>
      </FenetreSysteme>

      <FenetreSysteme etiquette="Son du Système" balayage={false}>
        <div className="flex items-center gap-3">
          <BoutonSon />
          <p>{son ? "Son activé." : "Son coupé : le bouton l'active pour écouter les sons."}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {SONS.map((s) => (
            <BoutonSysteme key={s.nom} variante="contour" disabled={!son} onClick={() => jouer(s.nom)}>
              {s.libelle}
            </BoutonSysteme>
          ))}
        </div>
      </FenetreSysteme>
    </div>
  );
}
