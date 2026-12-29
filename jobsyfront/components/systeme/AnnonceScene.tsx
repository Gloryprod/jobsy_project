"use client";

import { useEffect, useState } from "react";

/**
 * Phrase d'un grand moment qui arrive avec la page, sans déplacer le focus : la zone existe d'abord vide,
 * sinon les lecteurs d'écran ne lisent pas son premier contenu.
 */
export function AnnonceScene({ texte }: { texte: string }) {
  const [dite, setDite] = useState("");
  useEffect(() => {
    const attente = setTimeout(() => setDite(texte), 150);
    return () => clearTimeout(attente);
  }, [texte]);
  return (
    <p role="status" className="sr-only">
      {dite}
    </p>
  );
}
