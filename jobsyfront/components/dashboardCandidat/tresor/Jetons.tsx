"use client";

import useSWR from "swr";
import api from "@/lib/api";
import { ChiffreSysteme } from "@/components/systeme";
import { CarteDossier } from "../statut/ElementsDossier";
import { decrireMouvementJeton, type Jetons as DonneesJetons } from "./regles";

const lireJetons = (url: string): Promise<DonneesJetons> => api.get(url).then((reponse) => reponse.data.data);

/**
 * Les jetons du candidat (lot J4, première partie) : solde et journal, d'après GET /candidat/jetons (lot J1).
 * Sans réponse de l'API (route pas encore en ligne, réseau), la carte ne s'affiche pas : le reste du Trésor suffit.
 * La révision a son écran (/dashboard/candidats/revision) ; l'achat (J2) attend les conditions de vente.
 */
export function Jetons() {
  const { data } = useSWR<DonneesJetons>("/candidat/jetons", lireJetons, { shouldRetryOnError: false });
  if (!data) return null;

  return (
    <CarteDossier id="jetons" titre="Jetons">
      <p className="text-lg text-slate-900">
        Tu as <strong className="font-systeme tabular-nums"><ChiffreSysteme valeur={data.solde} /></strong> jeton{data.solde > 1 ? "s" : ""}.
      </p>
      <p className="text-sm text-slate-700">
        Tu gagnes des jetons par ton activité : l&apos;analyse de ton CV, chaque mission validée, chaque formation certifiée. Ils
        servent à restaurer ta vitalité par une courte révision.
      </p>
      {data.mouvements.length === 0 ? (
        <p className="text-slate-600">Aucun jeton pour l&apos;instant. Les premiers arrivent avec l&apos;analyse de ton CV.</p>
      ) : (
        <ul className="grid gap-2" aria-label="Journal des jetons">
          {data.mouvements.map((mouvement) => {
            const date = new Date(mouvement.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
            return (
              <li key={mouvement.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg border border-slate-200 p-3">
                <div className="grid min-w-0 gap-0.5">
                  <p className="font-semibold text-slate-900">{decrireMouvementJeton(mouvement.motif)}</p>
                  <p className="text-sm text-slate-600">{date}</p>
                </div>
                <p className={`shrink-0 font-bold tabular-nums ${mouvement.montant > 0 ? "text-emerald-700" : "text-slate-700"}`}>
                  {mouvement.montant > 0 ? "+" : "−"}
                  {Math.abs(mouvement.montant)} jeton{Math.abs(mouvement.montant) > 1 ? "s" : ""}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </CarteDossier>
  );
}
