"use client";

import { useEffect, useRef, useState } from "react";
import { useMouvementReduit } from "@/lib/mouvement";

const DUREE = 600;
const nombre = (n: number) => n.toLocaleString("fr-FR");

/**
 * Chiffre qui change (XP, solde, jetons, vitalité). Grammaire (lot A2) : il compte jusqu'à sa nouvelle
 * valeur en 600 ms ; en mode réduit, elle s'affiche directement.
 * Pendant le décompte, les lecteurs d'écran ne lisent que la valeur finale ; au repos, le texte est simple.
 */
export function ChiffreSysteme({ valeur, format = nombre }: { valeur: number; format?: (n: number) => string }) {
  const reduit = useMouvementReduit();
  const [affiche, setAffiche] = useState(valeur);
  const courant = useRef(valeur);

  useEffect(() => {
    const depart = courant.current;
    const duree = reduit || depart === valeur ? 0 : DUREE;
    const debut = performance.now();
    let image = requestAnimationFrame(function pas(maintenant) {
      const avance = duree ? Math.min(1, (maintenant - debut) / duree) : 1;
      // Décélération franche, comme la courbe ease-systeme ; la dernière image pose la valeur exacte
      courant.current = avance < 1 ? Math.round(depart + (valeur - depart) * (1 - (1 - avance) ** 3)) : valeur;
      setAffiche(courant.current);
      if (avance < 1) image = requestAnimationFrame(pas);
    });
    return () => cancelAnimationFrame(image);
  }, [valeur, reduit]);

  if (reduit || affiche === valeur) return <>{format(valeur)}</>;
  return (
    <>
      <span aria-hidden="true">{format(affiche)}</span>
      <span className="sr-only">{format(valeur)}</span>
    </>
  );
}
