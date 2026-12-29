import { useSyncExternalStore } from "react";

/**
 * Un réglage oui/non gardé sur l'appareil (localStorage), partagé entre les composants et les onglets ouverts.
 * Sans stockage (navigation privée stricte), le réglage vaut non et le choix n'est pas gardé.
 */
export function creerPreference(cle: string) {
  const abonnes = new Set<() => void>();

  const lire = (): boolean => {
    try {
      return localStorage.getItem(cle) === "1";
    } catch {
      return false;
    }
  };

  const regler = (valeur: boolean) => {
    try {
      localStorage.setItem(cle, valeur ? "1" : "0");
    } catch {
      // le choix vaut pour cette page seulement
    }
    abonnes.forEach((rappel) => rappel());
  };

  const abonner = (rappel: () => void) => {
    abonnes.add(rappel);
    const surStockage = (e: StorageEvent) => {
      if (e.key === cle) rappel();
    };
    window.addEventListener("storage", surStockage);
    return () => {
      abonnes.delete(rappel);
      window.removeEventListener("storage", surStockage);
    };
  };

  // Côté serveur et pendant l'hydratation : non
  const useValeur = () => useSyncExternalStore(abonner, lire, () => false);

  return { lire, regler, useValeur };
}
