import { useSyncExternalStore } from "react";
import type { InternalAxiosRequestConfig } from "axios";

declare module "axios" {
  interface AxiosRequestConfig {
    /** Requête lente en temps normal (questions générées par l'IA) : elle a son propre message d'attente, le bandeau l'ignore. */
    attenteLongue?: boolean;
    /** Numéro interne de la requête suivie par le bandeau. */
    attenteId?: number;
  }
}

/**
 * Bandeau d'attente (BandeauAttenteApi) : quand l'API tarde (réveil de Render, panne), la personne le sait
 * au lieu de regarder un chargement sans fin. Aucune requête n'est coupée.
 */
export type NiveauAttente = "normal" | "lent" | "muet";
export const DELAI_LENT = 8_000;
export const DELAI_MUET = 90_000;

const departs = new Map<number, number>();
const abonnes = new Set<() => void>();
let dernierId = 0;
let niveau: NiveauAttente = "normal";
let minuteur: ReturnType<typeof setTimeout> | undefined;

// Le niveau suit la plus ancienne requête encore sans réponse
function recalculer() {
  clearTimeout(minuteur);
  const attente = Date.now() - Math.min(...departs.values()); // -Infinity sans requête en cours
  const suivant: NiveauAttente = attente >= DELAI_MUET ? "muet" : attente >= DELAI_LENT ? "lent" : "normal";
  if (suivant !== niveau) {
    niveau = suivant;
    abonnes.forEach((rappel) => rappel());
  }
  if (departs.size && suivant !== "muet") minuteur = setTimeout(recalculer, (suivant === "lent" ? DELAI_MUET : DELAI_LENT) - attente);
}

/** Intercepteur de départ. Les envois de fichiers sont ignorés : sur une connexion faible, ils sont lents sans que l'API soit en cause. */
export function debutAttente(config: InternalAxiosRequestConfig) {
  if (typeof window === "undefined" || config.attenteLongue || config.data instanceof FormData) return config;
  config.attenteId = ++dernierId;
  departs.set(config.attenteId, Date.now());
  recalculer();
  return config;
}

/** À appeler à chaque réponse, réussie ou non (annulation comprise). */
export function finAttente(config?: InternalAxiosRequestConfig) {
  if (config?.attenteId && departs.delete(config.attenteId)) recalculer();
}

function abonner(rappel: () => void) {
  abonnes.add(rappel);
  return () => {
    abonnes.delete(rappel);
  };
}

export function useAttenteApi(): NiveauAttente {
  return useSyncExternalStore(abonner, () => niveau, () => "normal");
}
