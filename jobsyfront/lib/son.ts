import { creerPreference } from "./preference";

/**
 * Le son du Système (D54, plans/pending/animations.md) : des sons courts synthétisés par Web Audio, sans aucun fichier.
 * Coupé par défaut ; le choix est gardé sur l'appareil. Le navigateur n'autorise le son qu'après un geste du visiteur.
 */
export type NomSon = "fenetre" | "portail" | "recompense" | "rang" | "erreur" | "sceau" | "accord" | "carillon" | "versement" | "clic";

const preference = creerPreference("jobsy-son");
export const sonActif = preference.lire;
export const useSonActif = preference.useValeur;

let contexte: AudioContext | null = null;

function obtenirContexte(): AudioContext | null {
  if (contexte) return contexte;
  const Constructeur = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Constructeur) return null;
  try {
    contexte = new Constructeur();
  } catch {
    return null;
  }
  return contexte;
}

export function reglerSon(actif: boolean) {
  preference.regler(actif);
  // Appelé depuis un clic : c'est ce geste qui débloque le son pour la page
  if (actif) void obtenirContexte()?.resume();
}

type Ton = { frequence: number; vers?: number; debut?: number; duree: number; forme?: OscillatorType; volume?: number };

function ton(ctx: AudioContext, t0: number, { frequence, vers, debut = 0, duree, forme = "sine", volume = 0.05 }: Ton) {
  const t = t0 + debut;
  const oscillateur = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillateur.type = forme;
  oscillateur.frequency.setValueAtTime(frequence, t);
  if (vers) oscillateur.frequency.exponentialRampToValueAtTime(vers, t + duree);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  oscillateur.connect(gain).connect(ctx.destination);
  oscillateur.start(t);
  oscillateur.stop(t + duree + 0.02);
}

type Souffle = { debut?: number; duree: number; de: number; vers: number; volume?: number };

/** Bruit filtré dont la hauteur glisse de « de » à « vers » (en Hz) : un souffle. */
function souffle(ctx: AudioContext, t0: number, { debut = 0, duree, de, vers, volume = 0.08 }: Souffle) {
  const t = t0 + debut;
  const tampon = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duree), ctx.sampleRate);
  const echantillons = tampon.getChannelData(0);
  for (let i = 0; i < echantillons.length; i++) echantillons[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = tampon;
  const filtre = ctx.createBiquadFilter();
  filtre.type = "bandpass";
  filtre.Q.value = 1.2;
  filtre.frequency.setValueAtTime(de, t);
  filtre.frequency.exponentialRampToValueAtTime(vers, t + duree);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + duree * 0.35);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  source.connect(filtre).connect(gain).connect(ctx.destination);
  source.start(t);
  source.stop(t + duree);
}

const SONS: Record<NomSon, (ctx: AudioContext, t: number) => void> = {
  // Ouverture d'une fenêtre : un glissement bref vers l'aigu
  fenetre: (ctx, t) => {
    ton(ctx, t, { frequence: 660, vers: 990, duree: 0.14, volume: 0.04 });
    ton(ctx, t, { frequence: 1980, debut: 0.06, duree: 0.12, volume: 0.015 });
  },
  // Plongée dans le portail : un souffle qui s'enfonce, sur une basse qui descend
  portail: (ctx, t) => {
    souffle(ctx, t, { duree: 0.7, de: 2400, vers: 180, volume: 0.09 });
    ton(ctx, t, { frequence: 110, vers: 45, duree: 0.7, volume: 0.07 });
  },
  // Récompense : trois notes claires (do, mi, sol)
  recompense: (ctx, t) =>
    [1046.5, 1318.5, 1568].forEach((frequence, i) => ton(ctx, t, { frequence, debut: i * 0.07, duree: 0.9, forme: "triangle", volume: 0.035 })),
  // Rang gagné : un arpège qui monte et tient sa dernière note
  rang: (ctx, t) =>
    [523.25, 659.25, 783.99, 1046.5].forEach((frequence, i) =>
      ton(ctx, t, { frequence, debut: i * 0.09, duree: i === 3 ? 1.2 : 0.5, forme: "triangle", volume: 0.04 }),
    ),
  // Erreur : une note grave et douce, jamais stridente
  erreur: (ctx, t) => ton(ctx, t, { frequence: 220, vers: 185, duree: 0.22, forme: "triangle", volume: 0.05 }),
  // Sceau (séquestre, certificat, contrat) : une frappe sourde
  sceau: (ctx, t) => {
    ton(ctx, t, { frequence: 150, vers: 55, duree: 0.25, volume: 0.12 });
    souffle(ctx, t, { duree: 0.06, de: 3000, vers: 1500, volume: 0.04 });
  },
  // Rang de départ, révision réussie : un accord qui monte et reste ouvert
  accord: (ctx, t) =>
    [392, 523.25, 659.25].forEach((frequence, i) => ton(ctx, t, { frequence, debut: i * 0.12, duree: 1 - i * 0.12, forme: "triangle", volume: 0.035 })),
  // Invitation acceptée : deux notes de carillon
  carillon: (ctx, t) => [1318.5, 1568].forEach((frequence, i) => ton(ctx, t, { frequence, debut: i * 0.09, duree: 0.6, volume: 0.035 })),
  // Récompense versée : le carillon de la récompense, deux octaves plus bas
  versement: (ctx, t) =>
    [261.6, 329.6, 392].forEach((frequence, i) => ton(ctx, t, { frequence, debut: 0.3 + i * 0.09, duree: 0.9, forme: "triangle", volume: 0.055 })),
  // Quête accomplie : un clic
  clic: (ctx, t) => ton(ctx, t, { frequence: 1760, vers: 1174.7, duree: 0.05, forme: "triangle", volume: 0.04 }),
};

/** Au-delà de ce retard, un son n'a plus de rapport avec ce qui l'a demandé */
const RETARD_MAX = 300;

/** Joue un son du Système, seulement si le visiteur l'a activé. */
export function jouer(nom: NomSon) {
  if (!sonActif()) return;
  const ctx = obtenirContexte();
  if (!ctx) return;
  // Sans geste depuis le chargement de la page, le navigateur suspend le son : il attendrait le prochain clic pour partir
  const demande = performance.now();
  void ctx.resume().then(() => {
    if (performance.now() - demande < RETARD_MAX) SONS[nom](ctx, ctx.currentTime + 0.01);
  });
}
