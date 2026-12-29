"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { BarreProgression, BoutonSysteme, ChiffreSysteme, FenetreSysteme, FiltresSysteme } from "@/components/systeme";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { CLASSES_SAISIE } from "@/components/dashboardCandidat/commun/saisie";

const FILTRES = [
  { valeur: "toutes", libelle: "Toutes" },
  { valeur: "ouvertes", libelle: "Ouvertes à mon rang" },
  { valeur: "terminees", libelle: "Terminées" },
] as const;

const attendre = (ms: number) => new Promise((suite) => setTimeout(suite, ms));

/** Catalogue : la grammaire des actions (lot A2), à essayer en mode normal puis avec « réduire les animations ». */
export function ExempleGrammaire() {
  const [envoi, setEnvoi] = useState<"succes" | "erreur" | null>(null);
  const [filtre, setFiltre] = useState<(typeof FILTRES)[number]["valeur"]>("toutes");
  const [xp, setXp] = useState(460);
  const [refuse, setRefuse] = useState(false);
  const [liste, setListe] = useState(0);

  async function envoyer(issue: "succes" | "erreur") {
    setEnvoi(issue);
    await attendre(1500);
    setEnvoi(null);
    if (issue === "succes") toast.success("Candidature envoyée. L'entreprise te répond sous 72 h.");
    else toast.error("Le Système n'a pas pu joindre le serveur. Réessaie dans un instant.");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <FenetreSysteme etiquette="Appui, envoi, succès, erreur" balayage={false}>
        <p className="text-systeme-attenue">Survole, appuie, puis envoie : le trait court sur le contour jusqu&apos;à la réponse.</p>
        <div className="flex flex-wrap gap-3">
          <BoutonSysteme onClick={() => envoyer("succes")} chargement={envoi === "succes"} disabled={envoi !== null}>
            Envoyer
          </BoutonSysteme>
          <BoutonSysteme variante="contour" onClick={() => envoyer("erreur")} chargement={envoi === "erreur"} disabled={envoi !== null}>
            Provoquer une erreur
          </BoutonSysteme>
          <Dialog>
            <DialogTrigger asChild>
              <BoutonSysteme variante="contour">Ouvrir une fenêtre</BoutonSysteme>
            </DialogTrigger>
            <DialogContent showCloseButton={false} className="gap-0 border-0 bg-transparent p-0 shadow-none sm:max-w-md">
              <FenetreSysteme etiquette="Système">
                <DialogTitle className="font-systeme text-xl font-bold text-systeme-texte">Une fenêtre du Système</DialogTitle>
                <DialogDescription className="text-systeme-attenue">
                  Elle grandit depuis le bouton qui l&apos;ouvre, se découvre de haut en bas, puis le balayage passe.
                </DialogDescription>
                <DialogClose asChild>
                  <BoutonSysteme className="justify-self-start">Fermer</BoutonSysteme>
                </DialogClose>
              </FenetreSysteme>
            </DialogContent>
          </Dialog>
        </div>
      </FenetreSysteme>

      <FenetreSysteme etiquette="Chiffre et barre" balayage={false}>
        <p className="font-systeme text-3xl font-bold text-systeme-or tabular-nums">
          <ChiffreSysteme valeur={xp} /> XP
        </p>
        <BarreProgression libelle="Vers le rang C" valeur={xp} max={1000} detail={`${xp} / 1 000 XP`} />
        <div className="flex flex-wrap gap-3">
          <BoutonSysteme variante="contour" onClick={() => setXp((v) => Math.min(1000, v + 250))}>
            +250 XP
          </BoutonSysteme>
          <BoutonSysteme variante="contour" onClick={() => setXp(0)}>
            Remettre à zéro
          </BoutonSysteme>
        </div>
      </FenetreSysteme>

      <div className="grid content-start gap-4 rounded-lg border border-slate-200 bg-white p-5">
        <p className="font-semibold text-slate-900">Filtre, case et choix</p>
        <FiltresSysteme options={FILTRES} valeur={filtre} onChange={setFiltre} />
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm text-slate-800">
          <input type="checkbox" className="case-systeme case-marine size-4" />
          Seulement les missions ouvertes à mon rang
        </label>
        <fieldset className="flex flex-wrap gap-4 text-sm text-slate-800">
          <legend className="mb-1 font-semibold">Réseau</legend>
          {["MTN", "Moov"].map((reseau) => (
            <label key={reseau} className="inline-flex min-h-11 cursor-pointer items-center gap-2">
              <input type="radio" name="exemple-reseau" className="case-systeme case-marine size-4" />
              {reseau}
            </label>
          ))}
        </fieldset>
      </div>

      <form
        noValidate
        className="grid content-start gap-3 rounded-lg border border-slate-200 bg-white p-5"
        onSubmit={(e) => {
          e.preventDefault();
          setRefuse(true);
        }}
      >
        <label htmlFor="exemple-numero" className="font-semibold text-slate-900">
          Numéro Mobile Money
        </label>
        <input
          id="exemple-numero"
          inputMode="numeric"
          aria-invalid={refuse || undefined}
          aria-describedby={refuse ? "exemple-numero-erreur" : undefined}
          onChange={() => setRefuse(false)}
          className={CLASSES_SAISIE}
        />
        {refuse && (
          <p id="exemple-numero-erreur" className="text-sm font-semibold text-red-700">
            Il manque le numéro : 8 chiffres, sans indicatif.
          </p>
        )}
        <BoutonSysteme type="submit" className="justify-self-start">
          Valider le champ vide
        </BoutonSysteme>
      </form>

      <div className="grid content-start gap-3 rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-semibold text-slate-900">Liste et chargement</p>
          <BoutonSysteme variante="contour" onClick={() => setListe((n) => n + 1)} className="border-[#000080] text-[#000080]">
            Rejouer la liste
          </BoutonSysteme>
        </div>
        <ul key={liste} className="systeme-cascade grid gap-2">
          {["Portail de rang E", "Portail de rang D", "Portail de rang C", "Portail de rang B", "Portail de rang A", "Portail de rang S", "Portail spécial"].map((nom) => (
            <li key={nom} className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800">
              {nom}
            </li>
          ))}
        </ul>
        <div aria-hidden="true" className="systeme-squelette h-12 rounded-lg bg-slate-200" />
      </div>

    </div>
  );
}
