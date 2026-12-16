"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { creerPreference } from "@/lib/preference";
import { economieDonnees, useMouvementReduit } from "@/lib/mouvement";
import type { ScenePortail } from "./scenePortail";
import { enregistrerPlongeon } from "./plongeon";

// Le choix « arrêter l'animation » est gardé sur l'appareil (WCAG 2.2.2)
const pausePortail = creerPreference("jobsy-portail-pause");

// Étoiles du portail fixe : suite R2 (pseudo-aléatoire mais identique côté serveur et navigateur)
const ETOILES = Array.from({ length: 48 }, (_, i) => {
  const x = ((i * 0.7548777) % 1) * 100;
  const y = ((i * 0.5698403) % 1) * 100;
  const alpha = [0.35, 0.6, 0.85][i % 3];
  return `radial-gradient(1.5px 1.5px at ${x.toFixed(1)}% ${y.toFixed(1)}%, rgba(226,247,255,${alpha}), transparent)`;
}).join(",");

// Anneau aux couleurs des rangs : E en haut, puis D, C, B, A, S dans le sens des aiguilles d'une montre (segments de 56°, écarts de 4°)
const ANNEAU = `conic-gradient(from -28deg, ${["e", "d", "c", "b", "a", "s"]
  .map((rang, i) => `var(--color-rang-${rang}) ${i * 60}deg ${i * 60 + 56}deg, transparent ${i * 60 + 56}deg ${i * 60 + 60}deg`)
  .join(", ")})`;

/** Le portail dessiné en CSS : affiché d'abord, et pour de bon en mouvement réduit, sans WebGL ou en économie de données. */
function PortailFixe() {
  return (
    <div aria-hidden="true" className="absolute inset-0">
      <div className="absolute inset-0" style={{ backgroundImage: ETOILES }} />
      {/* La grille du Système, au sol, qui file vers l'horizon */}
      <div className="absolute inset-x-0 bottom-0 h-1/2 [perspective:320px] [mask-image:linear-gradient(to_top,#000_15%,transparent_85%)]">
        <div className="absolute inset-x-[-60%] bottom-0 h-[220%] origin-bottom [transform:rotateX(74deg)] bg-[linear-gradient(rgba(86,216,255,0.22)_1px,transparent_1px),linear-gradient(90deg,rgba(86,216,255,0.22)_1px,transparent_1px)] bg-[size:56px_56px]" />
      </div>
      {/* Mêmes règles que disposer() dans scenePortail.ts ; max-lg: car flowbite écrase sinon lg:left-* (voir Accueil.tsx) */}
      <div className="absolute aspect-square -translate-x-1/2 -translate-y-1/2 max-lg:top-[30%] max-lg:left-1/2 max-lg:w-[min(72cqw,40cqh)] lg:top-[52%] lg:left-[74%] lg:w-[min(36cqw,60cqh)]">
        <div className="absolute -inset-[40%] bg-[radial-gradient(closest-side,transparent_38%,rgba(86,216,255,0.22)_55%,transparent_100%)]" />
        {/* Le tunnel : des anneaux de plus en plus petits et une lumière au fond */}
        <div className="absolute inset-[1.5%] overflow-hidden rounded-full bg-[radial-gradient(circle,#fff_0%,rgba(86,216,255,0.55)_7%,rgba(41,56,217,0.25)_30%,#060B26_72%)]">
          {Array.from({ length: 7 }, (_, k) => {
            const taille = 92 / (1 + 0.55 * k);
            return (
              <div
                key={k}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-systeme-lueur"
                style={{ width: `${taille}%`, height: `${taille}%`, opacity: 0.12 + 0.05 * k }}
              />
            );
          })}
        </div>
        <div
          className="absolute inset-0 rounded-full [filter:brightness(1.45)_drop-shadow(0_0_10px_rgba(86,216,255,0.55))]"
          style={{
            backgroundImage: ANNEAU,
            mask: "radial-gradient(closest-side, transparent 94.5%, #000 95.5%, #000 99%, transparent 100%)",
          }}
        />
      </div>
    </div>
  );
}

/**
 * Le portail de l'accueil (lot A1, D51) : le portail fixe, remplacé en fondu par la scène 3D chargée à la demande.
 * À placer dans une section en position relative : il la remplit, et la scène plonge à mesure qu'on la fait défiler.
 */
export function Portail() {
  const reduit = useMouvementReduit();
  const pause = pausePortail.useValeur();
  const [scene3d, setScene3d] = useState(false);
  const zoneRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<ScenePortail | null>(null);

  useEffect(() => {
    if (reduit || economieDonnees()) return;
    let annule = false;
    let scene: ScenePortail | null = null;

    const lancer = () => {
      import("./scenePortail")
        .then(({ creerScenePortail }) => {
          const canvas = canvasRef.current;
          const zone = zoneRef.current;
          if (annule || !canvas || !zone) return null;
          return creerScenePortail({
            canvas,
            zone,
            surAbandon: () => {
              // Retour au portail fixe en fondu, puis la scène libère la carte graphique
              sceneRef.current = null;
              setScene3d(false);
              const perdue = scene;
              window.setTimeout(() => perdue?.detruire(), 900);
            },
          });
        })
        .then((creee) => {
          if (!creee) return;
          if (annule) return creee.detruire(); // page quittée pendant la compilation
          scene = creee;
          scene.mettreEnPause(pausePortail.lire());
          sceneRef.current = scene;
          setScene3d(true);
        })
        .catch(() => undefined); // hors ligne : le portail fixe reste
    };

    // Après le chargement complet (polices comprises), puis un moment calme : le texte s'affiche avant tout téléchargement 3D
    const inactif = "requestIdleCallback" in window; // absent de Safari
    let attente = 0;
    const programmer = () => {
      attente = inactif ? window.requestIdleCallback(lancer, { timeout: 2500 }) : window.setTimeout(lancer, 1200);
    };
    if (document.readyState === "complete") programmer();
    else window.addEventListener("load", programmer, { once: true });
    return () => {
      annule = true;
      window.removeEventListener("load", programmer);
      if (inactif) window.cancelIdleCallback(attente);
      else window.clearTimeout(attente);
      scene?.detruire();
      sceneRef.current = null;
    };
  }, [reduit]);

  useEffect(() => {
    sceneRef.current?.mettreEnPause(pause);
  }, [pause, scene3d]);

  useEffect(() => enregistrerPlongeon(() => sceneRef.current?.plonger() ?? false), []);

  const anime = scene3d && !reduit;

  return (
    <div ref={zoneRef} className="absolute inset-0 z-0">
      <div className="sticky top-0 h-svh overflow-hidden [container-type:size]">
        <PortailFixe />
        <div aria-hidden="true" className={cn("absolute inset-0 opacity-0 transition-opacity duration-(--duree-scene) ease-systeme", anime && "opacity-100")}>
          <canvas ref={canvasRef} className="block size-full" />
        </div>
        {anime && (
          <button
            type="button"
            onClick={() => pausePortail.regler(!pause)}
            className="absolute inline-flex max-lg:top-20 max-lg:right-3 size-11 cursor-pointer items-center justify-center rounded-full border border-systeme-lueur/40 bg-systeme-nuit/70 text-systeme-texte backdrop-blur transition-colors duration-(--duree-etat) hover:border-systeme-lueur hover:text-systeme-lueur focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-systeme-lueur lg:right-6 lg:bottom-6"
          >
            {pause ? <Play aria-hidden="true" className="size-5" /> : <Pause aria-hidden="true" className="size-5" />}
            <span className="sr-only">{pause ? "Relancer l'animation" : "Arrêter l'animation"}</span>
          </button>
        )}
      </div>
    </div>
  );
}
