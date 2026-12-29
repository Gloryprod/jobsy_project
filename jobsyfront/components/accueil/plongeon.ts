// Relie les liens de l'accueil à la scène du portail, sans contexte React : une seule scène par page.
let plongeur: (() => boolean) | null = null;

export function enregistrerPlongeon(f: () => boolean) {
  plongeur = f;
  return () => {
    if (plongeur === f) plongeur = null;
  };
}

/** Lance la plongée dans le portail. Faux sans scène animée : le lien navigue alors tout de suite. */
export const plonger = () => plongeur?.() ?? false;
