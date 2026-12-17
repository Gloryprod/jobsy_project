"use client";

import { useEffect, useRef, useState } from "react";
import { useMouvementReduit } from "@/lib/mouvement";

const DUREE = 600;
const nombre = (n: number) => n.toLocaleString("fr-FR");

/**
 * Chiffre qui change (XP, solde, jetons, vitalité). Grammaire (lot A2) : il compte jusqu'à sa nouvelle
 * valeur en 600 ms. Les lecteurs d'écran ne lisent que la valeur finale ; en mode réduit, elle s'affiche directement.
 */
export function ChiffreSysteme({ valeur, format = nombre }: { valeur: number; format?: (n: number) => string }) {
  const reduit = useMouvementReduit();
  const [affiche, setAffiche] = useState(valeur);
  const courant = useRef(valeur);

  useEffect(() => {
    const depart = courant.current;
    if (reduit || depart === valeur) {
      courant.current = valeur;
      return;
    }
    const debut = performance.now();
    let image = requestAnimationFrame(function pas(maintenant) {
      const avance = Math.min(1, (maintenant - debut) / DUREE);
      // Décélération franche, comme la courbe ease-systeme
      courant.current = Math.round(depart + (valeur - depart) * (1 - (1 - avance) ** 3));
      setAffiche(courant.current);
      if (avance < 1) image = requestAnimationFrame(pas);
    });
    return () => cancelAnimationFrame(image);
  }, [valeur, reduit]);

  return (
    <>
      <span aria-hidden="true">{format(reduit ? valeur : affiche)}</span>
      <span className="sr-only">{format(valeur)}</span>
    </>
  );
}
