"use client";

import { Fragment, useState } from "react";
import { Badge } from "@/components/ui/badge"; // Ou ton composant Badge perso
import { Timer, MailWarning, Eye, Loader2 } from "lucide-react";
import api from "@/lib/api";
import { messageErreur } from "@/lib/erreurs";
import { formaterHeure, formaterJour } from "@/lib/formats";
import { useMaintenant } from "@/components/systeme";

interface Candidat {

    id: number;
    domaine_competence : string;
    niveau_etude : string;
    bio : string;
    ville : string;

    user:{
        id: number;
        nom : string;
        prenom : string;
        email : string;
        role : string
    }
   
}

interface MissionOffer {
    id: number;
    application_id: number;
    start_date: string;
    start_time?: string | null;
    place: string;
    onboarding_instructions: string;
    contact_person: string;
    expires_at: string;
    accepted_at: string;
    declined_at: string;
    decline_reason: string;
    application : Application
}

interface Application {
    id: number;
    candidat_id: number;
    mission_id: number;
    status: 'draft' | 'pending' | 'accepted'| 'rejected';
    global_score: number;
    badge: string;
    ai_summary: string;
    created_at: string;
    completed_at: string;
    updated_at: string;
    candidat : Candidat
    mission_offers : MissionOffer
}

interface MissionOffersMonitoringProps {
    applications: Application[];
}

/** « 3 décembre à 14 h 30 » dans le fuseau du navigateur */
const formaterInstant = (date: string | null | undefined) => {
  const valeur = date ? new Date(date) : null;
  if (!valeur || Number.isNaN(valeur.getTime())) return null;
  return `${valeur.toLocaleDateString("fr-FR", { day: "numeric", month: "long" })} à ${formaterHeure(valeur.toTimeString().slice(0, 5))}`;
};

type Relance = { etat: "envoi" } | { etat: "envoyee" } | { etat: "erreur"; message: string };

export default function MissionOffersMonitoring({ applications }: MissionOffersMonitoringProps) {
  const maintenant = useMaintenant();
  const [ouverte, setOuverte] = useState<number | null>(null);
  const [relances, setRelances] = useState<Record<number, Relance>>({});

  const commonExpiry = applications.length > 0 
  ? new Date(Math.max(...applications.map(app => 
      new Date(app.mission_offers?.expires_at || 0).getTime()
    ))).toISOString()
  : null;
    
  const depassee = (date: string | null | undefined) => maintenant !== null && !!date && new Date(date).getTime() < maintenant;
  const isExpired = depassee(commonExpiry);
  // Offre encore sans réponse et dans son délai : la seule que l'API accepte de relancer
  const enAttente = (offer: MissionOffer) => !offer.accepted_at && !offer.declined_at && maintenant !== null && !depassee(offer.expires_at);

  const getStatusBadge = (offer: MissionOffer) => {
    if (offer.accepted_at) 
      return <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">Accepté</Badge>;
    
    if (offer.declined_at) 
      return <Badge className="bg-red-100 text-red-700 border-red-200">Refusé</Badge>;
    
    if (depassee(offer.expires_at))
      return <Badge className="bg-slate-100 text-slate-600 border-slate-200 italic">Expiré</Badge>;

    return <Badge className="bg-amber-100 text-amber-700 border-amber-200">En attente</Badge>;
  };

  // « Relancer manuellement » : le candidat reçoit de nouveau le rappel de l'offre, par e-mail et dans l'application
  const relancer = async (offer: MissionOffer) => {
    setRelances((r) => ({ ...r, [offer.id]: { etat: "envoi" } }));
    try {
      await api.post(`/mission-offers/${offer.id}/remind`);
      setRelances((r) => ({ ...r, [offer.id]: { etat: "envoyee" } }));
    } catch (e) {
      setRelances((r) => ({ ...r, [offer.id]: { etat: "erreur", message: messageErreur(e, "La relance n'a pas pu être envoyée. Réessaie.") } }));
    }
  };

  return (
    <div className="">
      <div className="mb-4">
        <div>
          {commonExpiry && (
            <div className={`p-4 rounded-2xl border flex items-center justify-between ${
              isExpired ? 'bg-red-50 border-red-100' : 'bg-amber-50 border-amber-100'
            }`}>
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-full ${isExpired ? 'bg-red-200 text-red-700' : 'bg-amber-200 text-amber-700'}`}>
                  <Timer size={20} />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase opacity-60">Échéance de l&apos;offre</p>
                  <p className={`font-bold ${isExpired ? 'text-red-700' : 'text-amber-800'}`}>
                    {new Date(commonExpiry).toLocaleString('fr-FR', { 
                      day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' 
                    })}
                  </p>
                </div>
              </div>
              
              <Badge className={isExpired ? "bg-red-600" : "bg-amber-700"}>
                {isExpired ? "Délai dépassé" : "Réponses en cours"}
              </Badge>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/50 border-b border-slate-100">
              <th className="p-4 text-[10px] font-black uppercase text-slate-600">Candidat</th>
              <th className="p-4 text-[10px] font-black uppercase text-slate-600">Statut</th>
              <th className="p-4 text-[10px] font-black uppercase text-slate-600">Actions</th>
            </tr>
          </thead>
          <tbody className="systeme-cascade divide-y divide-slate-50">
            {applications.map((application) => {
              const offer = application.mission_offers;
              const nom = `${application.candidat.user.nom} ${application.candidat.user.prenom}`;
              const detail = `offre-${offer.id}`;
              const relance = relances[offer.id];
              const reponse = offer.accepted_at
                ? `Acceptée le ${formaterInstant(offer.accepted_at)}`
                : offer.declined_at
                  ? `Refusée le ${formaterInstant(offer.declined_at)}${offer.decline_reason ? ` : ${offer.decline_reason}` : ""}`
                  : "Pas encore de réponse";
              const lignes: [string, string | null][] = [
                ["Rendez-vous", [formaterJour(offer.start_date), formaterHeure(offer.start_time)].filter(Boolean).join(", à ") || null],
                ["Lieu", offer.place],
                ["Contact sur place", offer.contact_person],
                ["Instructions", offer.onboarding_instructions],
                ["Réponse attendue avant le", formaterInstant(offer.expires_at)],
                ["Réponse du candidat", reponse],
              ];

              return (
                <Fragment key={application.id}>
                  <tr className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4">
                      <p className="font-bold text-slate-800">{nom}</p>
                    </td>
                    <td className="p-4">
                       {getStatusBadge(offer)}
                    </td>
                    <td className="p-4">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          aria-label={`Voir l'offre de ${nom}`}
                          aria-expanded={ouverte === offer.id}
                          aria-controls={detail}
                          onClick={() => setOuverte(ouverte === offer.id ? null : offer.id)}
                          className="cursor-pointer p-2 hover:bg-white rounded-lg border border-transparent hover:border-slate-200 text-slate-600 hover:text-[#000080] transition-all"
                        >
                          <Eye aria-hidden="true" size={18} />
                        </button>
                        {enAttente(offer) && (
                          <button
                            type="button"
                            title="Relancer manuellement"
                            aria-label={`Relancer ${nom} par e-mail`}
                            onClick={() => relancer(offer)}
                            disabled={relance?.etat === "envoi" || relance?.etat === "envoyee"}
                            aria-busy={relance?.etat === "envoi" || undefined}
                            className="p-2 text-amber-700 hover:bg-amber-50 rounded-xl transition-all cursor-pointer disabled:cursor-default disabled:opacity-50"
                          >
                            {relance?.etat === "envoi" ? <Loader2 aria-hidden="true" size={18} className="animate-spin motion-reduce:animate-none" /> : <MailWarning aria-hidden="true" size={18} />}
                          </button>
                        )}
                      </div>
                      <p role="status" className={relance?.etat === "envoyee" || relance?.etat === "erreur" ? `mt-1 text-xs font-semibold ${relance.etat === "erreur" ? "text-red-700" : "text-emerald-700"}` : "sr-only"}>
                        {relance?.etat === "envoyee" ? "Rappel envoyé au candidat." : relance?.etat === "erreur" ? relance.message : ""}
                      </p>
                    </td>
                  </tr>
                  {ouverte === offer.id && (
                    <tr id={detail} className="bg-slate-50/60">
                      <td colSpan={3} className="p-4">
                        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[max-content_1fr]">
                          {lignes.map(([libelle, valeur]) => (
                            <Fragment key={libelle}>
                              <dt className="font-semibold text-slate-600">{libelle}</dt>
                              <dd className="text-slate-900 whitespace-pre-line break-words">{valeur || "Non renseigné"}</dd>
                            </Fragment>
                          ))}
                        </dl>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}