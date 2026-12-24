"use client";

import { useEffect, useState } from "react";
import { lireVu, noterVu, pasEncoreVus } from "@/lib/dejaVu";

/**
 * Les éléments que le candidat n'a pas encore vus sur cet appareil, dès que les données arrivent. Ils sont aussitôt notés
 * comme vus, mais restent ici jusqu'à la fin de la visite. `elements` doit garder la même référence entre deux rendus.
 */
export function useNouveautes<E extends { id: number; date?: string | null }>(
  sujet: string,
  candidatId: number | undefined,
  elements: E[] | undefined,
): E[] {
  const [suivi, setSuivi] = useState<{ elements?: E[]; nouveautes: E[] }>({ nouveautes: [] });
  // Pendant le rendu, pas dans un effet : sinon l'état final apparaîtrait un instant avant la scène
  if (candidatId && elements && elements !== suivi.elements) {
    const neufs = pasEncoreVus(elements, lireVu<number[]>(sujet, candidatId));
    setSuivi({ elements, nouveautes: neufs.length > 0 ? neufs : suivi.nouveautes });
  }
  useEffect(() => {
    if (candidatId && elements) noterVu(sujet, candidatId, elements.map((e) => e.id));
  }, [sujet, candidatId, elements]);
  return suivi.nouveautes;
}
