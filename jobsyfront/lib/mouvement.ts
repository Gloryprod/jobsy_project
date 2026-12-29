import { useSyncExternalStore } from "react";

// Préférences de mouvement (plans/pending/animations.md, lot A0)

const REDUIT = "(prefers-reduced-motion: reduce)";

function abonnerReduit(rappel: () => void) {
  const requete = window.matchMedia(REDUIT);
  requete.addEventListener("change", rappel);
  return () => requete.removeEventListener("change", rappel);
}

/**
 * Vrai quand l'appareil demande moins d'animations. Côté serveur et pendant l'hydratation : vrai,
 * pour ne rien lancer avant de connaître la préférence.
 */
export function useMouvementReduit(): boolean {
  return useSyncExternalStore(abonnerReduit, () => window.matchMedia(REDUIT).matches, () => true);
}

type Connexion = { saveData?: boolean; effectiveType?: string };

/** Mode économie de données, ou réseau 2G : pas d'effet lourd à télécharger. Chrome Android seulement ; ailleurs, faux. */
export function economieDonnees(): boolean {
  const connexion = (navigator as Navigator & { connection?: Connexion }).connection;
  return Boolean(connexion?.saveData) || /2g$/.test(connexion?.effectiveType ?? "");
}
