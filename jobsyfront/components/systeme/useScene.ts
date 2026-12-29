"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { jouer, type NomSon } from "@/lib/son";
import { useMouvementReduit } from "@/lib/mouvement";

/** Aucun grand moment ne dépasse cette durée (plans/pending/animations.md) */
const DUREE_MAX = 1200;

/**
 * Un grand moment (lot A4) : la scène joue une fois, pendant 1,2 s au plus. Un toucher, un clic ou Échap passe à l'état final.
 * Poser `ref` et `data-scene={enScene || undefined}` sur le conteneur : les animations de globals.css n'existent que sous
 * [data-scene], et l'état final est l'apparence normale. En mode réduit, enScene reste faux ; le son, lui, est un choix à part.
 */
export function useScene<E extends HTMLElement>(active: boolean, son?: NomSon) {
  const ref = useRef<E>(null);
  const reduit = useMouvementReduit();
  const [finie, setFinie] = useState(false);
  const enScene = active && !reduit && !finie;

  // Effets de mise en page : la minuterie et le son partent quand la scène apparaît. Un effet ordinaire attend l'image
  // suivante, et jusqu'à 200 ms de plus quand la scène arrive avec un changement de page.
  useLayoutEffect(() => {
    if (active && son) jouer(son);
  }, [active, son]);

  useLayoutEffect(() => {
    if (!enScene) return;
    const finir = () => setFinie(true);
    const passer = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== "Escape") return;
      // Les barres se remplissent par une transition, que le retrait de data-scene n'arrête pas
      ref.current?.getAnimations({ subtree: true }).forEach((a) => {
        if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish();
      });
      // Après les autres écouteurs du même geste : une fenêtre doit encore savoir que la scène jouait, pour ne pas se fermer
      setTimeout(finir);
    };
    const fin = setTimeout(finir, DUREE_MAX);
    window.addEventListener("pointerdown", passer, true);
    window.addEventListener("keydown", passer, true);
    return () => {
      clearTimeout(fin);
      window.removeEventListener("pointerdown", passer, true);
      window.removeEventListener("keydown", passer, true);
    };
  }, [enScene]);

  return [ref, enScene] as const;
}
