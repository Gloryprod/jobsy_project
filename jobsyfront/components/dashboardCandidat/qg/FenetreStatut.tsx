"use client";

import { useEffect, useState } from "react";
import { AnnonceScene, FenetreSysteme, LignesValeurs, useScene, type LigneValeur } from "@/components/systeme";
import { useNotifications } from "@/hooks/useNotifications";
import { lireVu, noterVu } from "@/lib/dejaVu";
import { BlocRang } from "./BlocRang";
import { cvAnalyse } from "./quetes";
import { promotionsNonLues } from "./Reevaluation";
import type { ProfilCandidat } from "./types";

type Props = {
  prenom?: string | null;
  profil: ProfilCandidat;
  /** null tant que la liste n'est pas chargée : la ligne n'est alors pas affichée */
  missionsValidees: number | null;
  formationsCertifiees: number | null;
};

/** Fenêtre de statut du QG : rang, progression réelle vers le rang suivant, chiffres d'activité. */
export function FenetreStatut({ prenom, profil, missionsValidees, formationsCertifiees }: Props) {
  const { notifications } = useNotifications();
  const rang = cvAnalyse(profil) ? profil.rank?.rank : undefined;
  const [rangVu] = useState(() => lireVu<string>("rang", profil.id));
  useEffect(() => {
    if (rang) noterVu("rang", profil.id, rang);
  }, [rang, profil.id]);
  // Une promotion a sa propre scène (Reevaluation) : l'emblème ne se forge pas une deuxième fois derrière elle
  const [promu, setPromu] = useState(false);
  if (!promu && promotionsNonLues(notifications).length > 0) setPromu(true);
  // Grand moment (lot A4) : le rang tiré du CV, la première fois qu'il apparaît sur cet appareil
  const decouvert = !!rang && rangVu !== undefined && rang !== rangVu && !promu;
  const [ref, enScene] = useScene<HTMLDivElement>(decouvert, "accord");

  // Aucune valeur par défaut : une donnée absente n'est pas affichée
  const lignes: LigneValeur[] = [];
  if (missionsValidees !== null) lignes.push({ libelle: "Missions validées", valeur: missionsValidees });
  if (formationsCertifiees !== null) lignes.push({ libelle: "Formations certifiées", valeur: formationsCertifiees });
  if (typeof profil.streak_count === "number") {
    lignes.push({ libelle: "Série d'activité", valeur: `${profil.streak_count} jour${profil.streak_count > 1 ? "s" : ""}` });
  }
  if (typeof profil.vitality === "number") {
    lignes.push({ libelle: "Vitalité", valeur: `${profil.vitality} / 100`, ton: profil.vitality < 50 ? "alerte" : "normal" });
  }

  return (
    <FenetreSysteme ref={ref} data-scene={enScene} etiquette="Statut" titre={prenom || "Ton personnage"} niveauTitre={2}>
      {decouvert && <AnnonceScene texte={`Le Système a évalué ton rang : rang ${rang}.`} />}
      <BlocRang profil={profil} />

      {lignes.length > 0 && <LignesValeurs lignes={lignes} />}
    </FenetreSysteme>
  );
}
