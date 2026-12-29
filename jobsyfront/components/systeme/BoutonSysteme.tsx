import type { ButtonHTMLAttributes, ComponentProps, Ref } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Variante = "plein" | "contour";

function classesBouton(variante: Variante, className?: string) {
  return cn(
    // 44 px de haut minimum : cible tactile confortable. bouton-systeme : la règle d'appui des boutons ordinaires (lot A6) ne s'applique pas
    "bouton-systeme relative inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[3px] px-4 font-lisible text-[0.95rem] font-bold",
    // Grammaire (lot A2) : au survol la lueur monte sans bouger ; à l'appui le bouton s'enfonce et la lueur s'intensifie
    "transition-[scale,box-shadow,background-color,filter] duration-(--duree-etat) ease-systeme active:duration-(--duree-reflexe)",
    "not-disabled:hover:shadow-[0_0_14px_rgb(86_216_255/0.45)] not-disabled:active:scale-[0.97] not-disabled:active:shadow-[0_0_22px_rgb(86_216_255/0.7)] motion-reduce:active:scale-100",
    "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-systeme-lueur",
    // Pendant un envoi, le bouton reste vif : c'est le trait sur son contour qui dit d'attendre
    "disabled:cursor-not-allowed disabled:not-aria-busy:opacity-50 aria-busy:cursor-wait",
    variante === "plein"
      ? "bg-systeme-lueur text-systeme-nuit hover:brightness-110"
      : "border border-systeme-lueur bg-transparent text-systeme-lueur hover:bg-systeme-lueur/10",
    className,
  );
}

type PropsBouton = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: Variante;
  /** Désactive le bouton et affiche un indicateur pendant une action en cours. */
  chargement?: boolean;
  /** React 19 : la ref est une prop comme une autre, transmise au bouton (pour y rendre le focus). */
  ref?: Ref<HTMLButtonElement>;
};

export function BoutonSysteme({ variante = "plein", chargement = false, className, children, disabled, type = "button", ...reste }: PropsBouton) {
  return (
    <button
      type={type}
      disabled={disabled || chargement}
      aria-busy={chargement || undefined}
      className={classesBouton(variante, cn(chargement && "systeme-envoi", className))}
      {...reste}
    >
      {chargement && <Loader2 aria-hidden="true" className="size-4 animate-spin motion-reduce:hidden" />}
      {/* En mode réduit, le contour reste fixe et le texte dit que l'action est en cours.
          [display:…] plutôt que hidden et contents : flowbite redéfinit ces deux classes après les variantes de Tailwind */}
      {chargement && <span className="[display:none] motion-reduce:inline">En cours…</span>}
      <span className={cn("[display:contents]", chargement && "motion-reduce:hidden")}>{children}</span>
    </button>
  );
}

/** Même apparence que BoutonSysteme, pour aller vers une autre page. */
export function LienSysteme({ variante = "plein", className, ...reste }: ComponentProps<typeof Link> & { variante?: Variante }) {
  return <Link className={classesBouton(variante, className)} {...reste} />;
}
