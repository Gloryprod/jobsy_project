"use client";

import { DropdownMenuCheckboxItem } from "@/components/ui/dropdown-menu";
import { jouer, reglerSon, useSonActif } from "@/lib/son";

/**
 * « Son du Système » dans le menu du compte (lot A2) : même réglage que BoutonSon, en case cochable.
 * Le menu reste ouvert pour montrer le changement.
 */
export function CaseMenuSon({ className }: { className?: string }) {
  const actif = useSonActif();

  return (
    <DropdownMenuCheckboxItem
      checked={actif}
      onCheckedChange={(coche) => {
        reglerSon(coche);
        // Le son qui confirme l'activation : il ne joue que si le son vient d'être activé
        jouer("fenetre");
      }}
      onSelect={(e) => e.preventDefault()}
      className={className}
    >
      Son du Système
    </DropdownMenuCheckboxItem>
  );
}
