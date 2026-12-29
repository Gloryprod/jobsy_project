"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import useSWR, { mutate } from "swr";
import api from "@/lib/api";
import { messageErreur } from "@/lib/erreurs";
import { BarreProgression, BoutonSysteme, ChiffreSysteme, FenetreSysteme, LienSysteme, useScene } from "@/components/systeme";
import { Alerte } from "../epreuve/Alerte";

type QuestionRevision = { id: number; question: string; options: string[]; plusieurs_reponses: boolean };
type RevisionEnCours = { id: number; tentative: number; questions: QuestionRevision[] };
type EtatRevision = {
  vitalite: number;
  cout: number;
  seuil: number;
  solde: number;
  disponible: boolean;
  reprise_gratuite: boolean;
  revision: RevisionEnCours | null;
};
type Resultat = {
  reussie: boolean;
  bonnes_reponses: number;
  total: number;
  seuil: number;
  vitalite: number;
  reprise_gratuite: boolean;
  /** Vitalité d'avant la révision, pour la scène */
  avant: number;
};

const lireEtat = (url: string): Promise<EtatRevision> => api.get(url).then((reponse) => reponse.data.data);
const CLASSES_TITRE = "font-systeme text-xl leading-tight font-bold text-balance text-systeme-texte focus:outline-none";

/**
 * La révision (lot J4) : une courte série de questions payée en jetons, qui remet la vitalité à 100 (API du lot J3).
 * Les bonnes réponses ne viennent jamais de l'API : la correction est faite côté serveur.
 */
export function Revision() {
  const etat = useSWR<EtatRevision>("/candidat/revision", lireEtat);
  const [revision, setRevision] = useState<RevisionEnCours | null>(null);
  const [reponses, setReponses] = useState<Record<number, string[]>>({});
  const [resultat, setResultat] = useState<Resultat | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const titreRef = useRef<HTMLHeadingElement>(null);
  // Grand moment (lot A4) : la vitalité remonte et sa barre se remplit
  const [ref, enScene] = useScene<HTMLDivElement>(!!resultat?.reussie, "accord");

  // Une révision commencée lors d'une visite précédente reprend là où elle en était
  const enCours = revision ?? (resultat ? null : (etat.data?.revision ?? null));
  const phase = resultat ? "resultat" : enCours ? "questions" : "accueil";

  // À chaque changement d'étape, le focus va sur le nouveau titre (sauf au premier affichage)
  const premiereEtape = useRef(true);
  useEffect(() => {
    if (premiereEtape.current) {
      premiereEtape.current = false;
      return;
    }
    titreRef.current?.focus();
  }, [phase]);

  const commencer = async () => {
    setEnvoi(true);
    setErreur(null);
    try {
      const reponse = await api.post("/candidat/revision");
      setRevision(reponse.data.data);
      setReponses({});
      setResultat(null);
    } catch (e) {
      setErreur(messageErreur(e, "La révision n'a pas pu commencer. Réessaie dans un instant."));
      void etat.mutate();
    } finally {
      setEnvoi(false);
    }
  };

  const envoyer = async (e: FormEvent) => {
    e.preventDefault();
    if (!enCours) return;
    setEnvoi(true);
    setErreur(null);
    try {
      const reponse = await api.post(`/candidat/revision/${enCours.id}/reponses`, { reponses });
      setResultat({ ...reponse.data.data, avant: etat.data?.vitalite ?? 0 });
      setRevision(null);
      // Vitalité et solde ont changé : le QG, le Trésor et cette page se rechargent
      void Promise.allSettled([etat.mutate(), mutate("/candidat/profile-elements"), mutate("/candidat/jetons")]);
    } catch (erreurEnvoi) {
      setErreur(messageErreur(erreurEnvoi, "Tes réponses n'ont pas pu être envoyées. Réessaie dans un instant."));
    } finally {
      setEnvoi(false);
    }
  };

  const cocher = (question: QuestionRevision, option: string, coche: boolean) =>
    setReponses((actuelles) => {
      const avant = actuelles[question.id] ?? [];
      const apres = question.plusieurs_reponses ? (coche ? [...avant, option] : avant.filter((o) => o !== option)) : [option];
      return { ...actuelles, [question.id]: apres };
    });

  if (etat.isLoading) {
    return (
      <div className="p-2 sm:p-4">
        <div className="h-64 max-w-3xl systeme-squelette rounded-[4px] bg-systeme-panneau" aria-busy="true" aria-label="Chargement de la révision" />
      </div>
    );
  }

  if (etat.error || !etat.data) {
    return (
      <div className="p-2 sm:p-4">
        <FenetreSysteme etiquette="Révision" ton="alerte" balayage={false} className="max-w-3xl">
          <h1 className={CLASSES_TITRE}>La révision n&apos;a pas pu se charger</h1>
          <p className="text-systeme-attenue">Vérifie ta connexion internet, puis réessaie.</p>
          <BoutonSysteme onClick={() => etat.mutate()} className="justify-self-start">
            Réessayer
          </BoutonSysteme>
        </FenetreSysteme>
      </div>
    );
  }

  const infos = etat.data;
  let contenu;

  if (resultat) {
    contenu = (
      <FenetreSysteme ref={ref} data-scene={enScene} etiquette="Révision" ton={resultat.reussie ? "recompense" : "alerte"} className="max-w-3xl">
        <h1 ref={titreRef} tabIndex={-1} className={CLASSES_TITRE}>
          {resultat.reussie ? "Révision réussie" : "Révision ratée"}
        </h1>
        <p className="text-systeme-texte">
          <strong className="font-systeme tabular-nums">
            {resultat.bonnes_reponses} bonne{resultat.bonnes_reponses > 1 ? "s" : ""} réponse{resultat.bonnes_reponses > 1 ? "s" : ""} sur{" "}
            {resultat.total}.
          </strong>{" "}
          {resultat.reussie ? (
            <>Ta vitalité remonte à {enScene ? <ChiffreSysteme valeur={resultat.vitalite} depuis={resultat.avant} delai={300} /> : resultat.vitalite}.</>
          ) : (
            `Il en faut ${resultat.seuil} pour restaurer ta vitalité.`
          )}
        </p>
        {resultat.reussie && (
          <BarreProgression libelle="Vitalité" valeur={resultat.vitalite} max={100} depuis={resultat.avant} detail={`${resultat.vitalite} / 100`} />
        )}
        {!resultat.reussie && (
          <p className="text-systeme-attenue">
            {resultat.reprise_gratuite
              ? "Tu peux la refaire une fois sans payer."
              : `Une nouvelle révision coûte ${infos.cout} jetons.`}
          </p>
        )}
        <Alerte message={erreur} />
        <div className="flex flex-wrap gap-2.5">
          {!resultat.reussie && resultat.reprise_gratuite && (
            <BoutonSysteme onClick={commencer} chargement={envoi}>
              Refaire la révision
            </BoutonSysteme>
          )}
          <LienSysteme href="/dashboard/candidats" variante={resultat.reussie || !resultat.reprise_gratuite ? "plein" : "contour"}>
            Retour au QG
          </LienSysteme>
        </div>
      </FenetreSysteme>
    );
  } else if (enCours) {
    const toutesRepondues = enCours.questions.every((q) => (reponses[q.id] ?? []).length > 0);
    contenu = (
      <FenetreSysteme etiquette="Révision" className="max-w-3xl">
        <h1 ref={titreRef} tabIndex={-1} className={CLASSES_TITRE}>
          Révision : {enCours.questions.length} questions
        </h1>
        <p className="text-systeme-attenue">
          Il faut {infos.seuil} bonnes réponses pour restaurer ta vitalité.
          {enCours.tentative > 1 && " C'est ta seconde chance : elle ne coûte rien."}
        </p>
        <form onSubmit={envoyer} className="grid gap-5">
          {enCours.questions.map((question, index) => (
            <fieldset key={question.id} className="rounded-[3px] border border-systeme-lueur/30 p-4">
              {/* Légende flottante : elle reste dans le cadre au lieu de chevaucher sa bordure */}
              <legend className="float-left mb-2 w-full font-bold text-systeme-texte">
                <span className="font-systeme text-systeme-lueur">{index + 1}. </span>
                {question.question}
              </legend>
              <div className="clear-both grid gap-1">
                {question.plusieurs_reponses && <p className="text-sm text-systeme-attenue">Plusieurs réponses possibles.</p>}
                {question.options.map((option, n) => {
                  const id = `revision-${question.id}-${n}`;
                  return (
                    <label key={id} htmlFor={id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-[3px] px-2 py-1.5 text-systeme-texte hover:bg-systeme-lueur/10">
                      <input
                        id={id}
                        type={question.plusieurs_reponses ? "checkbox" : "radio"}
                        name={`revision-${question.id}`}
                        value={option}
                        checked={(reponses[question.id] ?? []).includes(option)}
                        onChange={(evt) => cocher(question, option, evt.target.checked)}
                        disabled={envoi}
                        className="size-4 shrink-0 case-systeme"
                      />
                      <span>{option}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}
          <Alerte message={erreur} />
          <div className="grid gap-2">
            <BoutonSysteme type="submit" disabled={!toutesRepondues} chargement={envoi} className="justify-self-start">
              Valider mes réponses
            </BoutonSysteme>
            {!toutesRepondues && <p className="text-sm text-systeme-attenue">Réponds à toutes les questions pour valider.</p>}
          </div>
        </form>
      </FenetreSysteme>
    );
  } else if (!infos.disponible) {
    contenu = (
      <FenetreSysteme etiquette="Révision" className="max-w-3xl">
        <h1 ref={titreRef} tabIndex={-1} className={CLASSES_TITRE}>
          La révision arrive bientôt
        </h1>
        <p className="text-systeme-attenue">
          Ses questions viennent des formations de base de savoir-être, en préparation. Ta vitalité est à{" "}
          <strong className="font-systeme text-systeme-texte tabular-nums">{infos.vitalite}</strong>. Elle ne bloque aucune de tes candidatures.
        </p>
        <LienSysteme href="/dashboard/candidats" variante="contour" className="justify-self-start">
          Retour au QG
        </LienSysteme>
      </FenetreSysteme>
    );
  } else if (infos.vitalite >= 100) {
    contenu = (
      <FenetreSysteme etiquette="Révision" ton="recompense" className="max-w-3xl">
        <h1 ref={titreRef} tabIndex={-1} className={CLASSES_TITRE}>
          Ta vitalité est au maximum
        </h1>
        <p className="text-systeme-attenue">
          Pas besoin de révision. Ta vitalité baisse seulement après 14 jours sans venir sur Jobsy.
        </p>
        <LienSysteme href="/dashboard/candidats" className="justify-self-start">
          Retour au QG
        </LienSysteme>
      </FenetreSysteme>
    );
  } else {
    const manque = infos.reprise_gratuite ? 0 : Math.max(0, infos.cout - infos.solde);
    contenu = (
      <FenetreSysteme etiquette="Révision" ton="alerte" className="max-w-3xl">
        <h1 ref={titreRef} tabIndex={-1} className={CLASSES_TITRE}>
          Restaure ta vitalité
        </h1>
        <p className="text-systeme-texte">
          Ta vitalité est à <strong className="font-systeme tabular-nums">{infos.vitalite}</strong>. Une courte révision la remet à 100 : il suffit de{" "}
          {infos.seuil} bonnes réponses. Elle ne bloque aucune de tes candidatures.
        </p>
        <p className="text-systeme-attenue">
          {infos.reprise_gratuite ? (
            "Ta dernière révision est ratée : tu peux la refaire une fois sans payer."
          ) : (
            <>
              Elle coûte <strong className="text-systeme-or">{infos.cout} jetons</strong>. Tu en as{" "}
              <strong className="font-systeme text-systeme-texte tabular-nums">{infos.solde}</strong>.
            </>
          )}
        </p>
        {manque > 0 && (
          <p className="text-systeme-attenue">
            Il te manque {manque} jeton{manque > 1 ? "s" : ""}. Tu en gagnes avec l&apos;analyse de ton CV, chaque mission validée et chaque formation
            certifiée.
          </p>
        )}
        <Alerte message={erreur} />
        <div className="flex flex-wrap gap-2.5">
          <BoutonSysteme onClick={commencer} chargement={envoi} disabled={manque > 0}>
            {infos.reprise_gratuite ? "Refaire la révision" : `Commencer la révision (${infos.cout} jetons)`}
          </BoutonSysteme>
          <LienSysteme href="/dashboard/candidats/loot" variante="contour">
            Voir mes jetons
          </LienSysteme>
        </div>
      </FenetreSysteme>
    );
  }

  return <div className="grid p-2 font-lisible sm:p-4">{contenu}</div>;
}
