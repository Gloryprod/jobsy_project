"use client";

import useSWR from "swr";
import api from "@/lib/api";
import { formaterXp, progressionVersRangSuivant } from "@/lib/progression";
import { XP_MISSION_VALIDEE } from "@/lib/recompense";
import { AnnonceScene, BarreProgression, ChiffreSysteme, FenetreSysteme, useScene } from "@/components/systeme";
import type { ProfilCandidat } from "../qg/types";
import type { Jetons } from "../tresor/regles";
import type { OffreDetaillee } from "./types";

/**
 * Grand moment (lot A4) : une mission vient d'être validée par l'entreprise. Les 250 XP montent vers la barre de progression,
 * et les jetons rejoignent leur compteur. Affiché une seule fois, à la première visite du journal après la validation.
 */
export function MissionValidee({ offres }: { offres: OffreDetaillee[] }) {
  // Relus au moment de la scène : le profil gardé en cache peut dater d'avant la validation
  const { data } = useSWR(
    ["mission-validee", ...offres.map((o) => o.id)],
    async () => {
      const [profil, jetons] = await Promise.all([
        api.get("/candidat/profile-elements").then((r) => r.data.data as ProfilCandidat),
        // Sans réponse pour les jetons, la scène garde l'XP
        api.get("/candidat/jetons").then((r) => r.data.data as Jetons, () => null),
      ]);
      return { profil, jetons };
    },
    { revalidateOnFocus: false, revalidateOnReconnect: false },
  );
  const [ref, enScene] = useScene<HTMLDivElement>(!!data, "recompense");
  if (!data) return null;

  const { profil, jetons } = data;
  const { xp, actuel, suivant } = progressionVersRangSuivant(profil.score, profil.rank?.rank);
  const gainXp = XP_MISSION_VALIDEE * offres.length;
  const gainJetons = (jetons?.mouvements ?? [])
    .filter((m) => m.motif === "mission_validee")
    .slice(0, offres.length)
    .reduce((total, m) => total + m.montant, 0);
  const titres = offres.map((o) => o.application?.mission?.title ?? "Mission");
  const gains = `+${gainXp} XP${gainJetons > 0 ? ` et +${gainJetons} jetons` : ""}`;

  return (
    <FenetreSysteme
      ref={ref}
      data-scene={enScene}
      etiquette="Système"
      ton="recompense"
      titre={offres.length === 1 ? `Mission validée : ${titres[0]}` : `${offres.length} missions validées`}
    >
      <AnnonceScene texte={`${titres.join(", ")} : mission validée, ${gains}.`} />
      {suivant ? (
        <BarreProgression
          libelle={`Vers le rang ${suivant.rank}`}
          valeur={xp}
          min={actuel.points}
          max={suivant.points}
          depuis={xp - gainXp}
          detail={`${formaterXp(xp)} sur ${formaterXp(suivant.points)}`}
        />
      ) : (
        <p className="text-systeme-attenue">Ton expérience : {formaterXp(xp)}.</p>
      )}
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
        <p className="systeme-montee font-systeme text-2xl font-bold text-systeme-or">+{gainXp} XP</p>
        {jetons && gainJetons > 0 && (
          <p className="systeme-montee text-systeme-attenue">
            <strong className="font-systeme text-2xl text-systeme-or">+{gainJetons} jetons</strong>, tu en as{" "}
            <strong className="font-systeme text-systeme-texte tabular-nums">
              {enScene ? <ChiffreSysteme valeur={jetons.solde} depuis={jetons.solde - gainJetons} delai={300} /> : jetons.solde.toLocaleString("fr-FR")}
            </strong>
          </p>
        )}
      </div>
    </FenetreSysteme>
  );
}
