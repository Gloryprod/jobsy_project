import { ViewTransition, type ReactNode } from "react";

/**
 * Zone principale d'une page (un seul élément `main`). Grammaire (lot A3) : à chaque navigation, l'ancienne page s'efface
 * et la nouvelle arrive ; l'en-tête, les barres et tout ce qui flotte au-dessus ne bougent pas (globals.css).
 * Sans View Transitions, ou avec le bouton « Précédent » du navigateur, la page change sans animation.
 */
export function ChangementDePage({ children }: { children: ReactNode }) {
  return <ViewTransition default="systeme-page">{children}</ViewTransition>;
}

/** Fenêtre principale d'une page publique : elle glisse de sa place dans l'ancienne page à sa place dans la nouvelle. Une seule par page. */
export function FenetrePrincipale({ children }: { children: ReactNode }) {
  return (
    <ViewTransition name="systeme-principale" share="systeme-principale" default="none">
      {children}
    </ViewTransition>
  );
}
