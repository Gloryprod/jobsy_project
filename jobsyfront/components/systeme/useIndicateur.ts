import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";

/**
 * Position de l'élément actif dans son conteneur (qui doit être en position relative), pour un indicateur qui glisse
 * d'une entrée à l'autre. `cle` change quand l'élément actif ou la mise en page change.
 * Sans style rendu (avant la première mesure, ou sans élément actif), l'entrée active porte elle-même son fond.
 */
export function useIndicateur<E extends HTMLElement>(selecteur: string, cle: unknown) {
  const conteneur = useRef<E>(null);
  const [indicateur, setIndicateur] = useState<CSSProperties>();

  useLayoutEffect(() => {
    const element = conteneur.current;
    if (!element) return;
    const placer = () => {
      const actif = element.querySelector<HTMLElement>(selecteur);
      setIndicateur(
        actif ? { width: actif.offsetWidth, height: actif.offsetHeight, translate: `${actif.offsetLeft}px ${actif.offsetTop}px` } : undefined,
      );
    };
    placer();
    // Les entrées bougent avec la largeur disponible : l'indicateur suit
    const observateur = new ResizeObserver(placer);
    observateur.observe(element);
    return () => observateur.disconnect();
  }, [selecteur, cle]);

  return [conteneur, indicateur] as const;
}
