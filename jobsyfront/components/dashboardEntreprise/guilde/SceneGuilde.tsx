"use client";

import { PortailMini, SceauSysteme, useScene } from "@/components/systeme";

/** Les grands moments de l'entreprise (lot A5, plans/pending/animations.md) */
export type SceneAnnonce = { type: "publiee" | "sequestre" | "contrat" | "versement"; detail?: string };

const SONS = { publiee: "portail", sequestre: "sceau", contrat: "sceau", versement: "versement" } as const;

// Une fiche de mission, ou un contrat, en trois traits
function Fiche({ className = "" }: { className?: string }) {
  return (
    <span className={`grid h-12 w-10 content-start gap-1.5 rounded-[3px] border border-systeme-lueur bg-systeme-panneau p-1.5 shadow-[0_0_14px_rgba(86,216,255,0.35)] ${className}`}>
      <span className="h-1 w-3/5 rounded-full bg-systeme-lueur/80" />
      <span className="h-1 w-full rounded-full bg-systeme-lueur/35" />
      <span className="h-1 w-4/5 rounded-full bg-systeme-lueur/35" />
    </span>
  );
}

function Decor({ type }: { type: SceneAnnonce["type"] }) {
  // La mission sort d'un petit portail
  if (type === "publiee")
    return (
      <>
        <PortailMini className="systeme-portail size-16" />
        <Fiche className="systeme-emergence absolute inset-0 m-auto" />
      </>
    );
  // Le contrat se scelle
  if (type === "contrat")
    return (
      <span className="relative">
        <Fiche />
        <SceauSysteme className="absolute -right-4 -bottom-3 size-8" />
      </span>
    );
  // Le sceau du séquestre se ferme sur la récompense
  if (type === "sequestre") return <SceauSysteme className="size-12" />;
  // Le sceau s'ouvre, et la récompense part vers le candidat, nommé dans le texte voisin
  return (
    <>
      <SceauSysteme brise className="size-12" />
      <span className="pointer-events-none absolute top-1/2 left-full flex -translate-y-1/2 gap-1.5 [--chute:0px] [--glisse:44px]">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="systeme-goutte size-2 rounded-full bg-systeme-or shadow-[0_0_10px_var(--color-systeme-or)]" />
        ))}
      </span>
    </>
  );
}

/**
 * Un grand moment de l'entreprise : la scène se joue dans une tuile marine, à gauche de l'annonce. La tuile est décorative, le
 * texte dit tout. La scène joue une fois par montage : l'appelant donne une clé neuve à chaque annonce.
 */
export function SceneGuilde({ scene, texte }: { scene: SceneAnnonce; texte: string }) {
  const [ref, enScene] = useScene<HTMLDivElement>(true, SONS[scene.type]);
  return (
    <div ref={ref} data-scene={enScene || undefined} className="flex items-center gap-4">
      <span aria-hidden="true" className="relative grid size-20 shrink-0 place-items-center rounded-lg bg-[#000080]">
        <Decor type={scene.type} />
      </span>
      <div className="grid min-w-0 gap-0.5">
        <p>{texte}</p>
        {scene.detail && <p className="font-bold text-slate-900">{scene.detail}</p>}
      </div>
    </div>
  );
}
