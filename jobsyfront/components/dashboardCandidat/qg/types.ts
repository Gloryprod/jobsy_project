// Formes des réponses de l'API utilisées par le QG candidat (voir les contrôleurs cités).
import type { Rang } from "@/lib/progression";

/** Statuts d'une offre dont la mission est validée : l'XP est accordée à « validated ». */
export const STATUTS_MISSION_VALIDEE = ["validated", "completed"];

/** GET /candidat/profile-elements (ProfileController::setProfileElements) */
export type ProfilCandidat = {
  id: number;
  score?: number | null;
  vitality?: number | null;
  streak_count?: number | null;
  domaine_competence?: string | null;
  rank?: Rang | null;
  skills?: { id: number; name: string }[];
};

/** mission_offers : relation hasOne de la candidature */
export type OffreMission = {
  id: number;
  status?: string | null;
  expires_at?: string | null;
  accepted_at?: string | null;
  declined_at?: string | null;
  start_date?: string | null;
  /** Note sur 5 donnée par l'entreprise à la validation */
  rating?: number | null;
  /** Renseigné par l'entreprise à l'arrivée du candidat */
  is_on_time?: boolean | null;
};

export type MissionResume = {
  id: number;
  title: string;
  company?: string | null;
  location?: string | null;
  /** decimal(10,2) : arrive sous forme de texte, par exemple "45000.00" */
  reward?: number | string | null;
  deadline?: string | null;
};

/** GET /missions/{candidat}/myapplications (CandidatureController::getApplications) */
export type Candidature = {
  id: number;
  status: string;
  created_at?: string;
  mission: MissionResume | null;
  mission_offers?: OffreMission | null;
};

/** GET /courses/my-learnings (CourseCatalogueController::myLearnings) */
export type Inscription = {
  id: number;
  course_id: number;
  progress_percentage?: number | null;
  status: string;
  certificate_hash?: string | null;
  certified_at?: string | null;
  course: { id: number; title: string; reward_xp?: number | null } | null;
};

/** GET /candidat/proposals (CandidatProposalController::index). */
export type Proposition = {
  id: number;
  mission_id?: number | null;
  /** pending, accepted, declined, ou expired : sans réponse 7 jours après l'envoi (MissionProposal::DUREE_VALIDITE_JOURS) */
  status: string;
  subject: string;
  /** Texte riche saisi par l'entreprise : à afficher avec SafeHtml */
  message: string;
  sent_at?: string | null;
  /** Fin de validité de l'invitation tant qu'elle attend une réponse */
  expires_at?: string | null;
  responded_at?: string | null;
  mission: {
    id: number | null;
    title: string;
    /** reward : montant de la mission (corrigé dans l'API, la réponse renvoyait « budget », toujours vide) */
    reward?: number | string | null;
    location?: string | null;
    deadline?: string | null;
    /** Mission désactivée ou clôturée : l'API refuse l'acceptation (410) */
    active?: boolean | null;
    closed_at?: string | null;
  };
  entreprise: { nom_entreprise: string; logo?: string | null; secteur_activite?: string | null };
};
