/**
 * Champ de saisie de la couche réalité (carte blanche), avec le texte en 16 px pour éviter le zoom sur téléphone.
 * Grammaire (lot A2) : un champ refusé se colore et un trait rouge se dessine dessous, en 200 ms.
 */
export const CLASSES_SAISIE =
  "w-full rounded-lg border border-slate-300 bg-white p-3 text-base text-slate-900 placeholder:text-slate-400 transition-[border-color,box-shadow] duration-(--duree-etat) focus:border-[#000080] focus:ring-2 focus:ring-[#000080]/30 focus:outline-none aria-invalid:border-red-600 aria-invalid:shadow-[inset_0_-2px_0_var(--color-red-600)] read-only:bg-slate-50 disabled:bg-slate-50";
