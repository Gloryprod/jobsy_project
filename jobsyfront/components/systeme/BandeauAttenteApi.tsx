"use client";

import { usePathname } from "next/navigation";
import { LoaderCircle, TriangleAlert } from "lucide-react";
import { useAttenteApi } from "@/lib/attenteApi";

/**
 * Bandeau de tout le site, rendu une fois depuis app/layout.tsx : il prévient quand l'API tarde à répondre
 * (8 s : réveil, 90 s : pas de réponse) et disparaît dès que les réponses arrivent. Il ne coupe aucune requête.
 */
export function BandeauAttenteApi() {
  const niveau = useAttenteApi();
  const chemin = usePathname() ?? "";
  const sobre = chemin.startsWith("/dashboard/admin");
  const vous = sobre || chemin.startsWith("/dashboard/entreprises");
  // Sur téléphone, l'espace candidat a une barre en bas de l'écran
  const hauteur = chemin.startsWith("/dashboard/candidats") ? "bottom-24 md:bottom-4" : "bottom-4";
  const muet = niveau === "muet";

  const habillage = sobre
    ? `rounded-lg border border-slate-200 border-l-4 bg-white text-[#0f172a] shadow-lg ${muet ? "border-l-[#b91c1c]" : "border-l-[#000080]"}`
    : `rounded border bg-linear-to-b from-systeme-panneau to-systeme-nuit text-systeme-texte shadow-[0_0_24px_rgb(86_216_255/0.25)] ${muet ? "border-systeme-alerte" : "border-systeme-lueur"}`;

  return (
    <div role="status" className={`pointer-events-none fixed inset-x-4 z-[60] flex justify-center ${hauteur}`}>
      {niveau !== "normal" && (
        <p
          key={niveau}
          className={`flex max-w-md items-center gap-3 px-4 py-3 font-lisible text-[0.95rem] animate-[systeme-notification_var(--duree-fenetre)_var(--ease-systeme)_both] motion-reduce:animate-[systeme-fondu_150ms_ease-out_both] ${habillage}`}
        >
          {muet ? (
            <TriangleAlert aria-hidden="true" className={`size-5 shrink-0 ${sobre ? "text-[#b91c1c]" : "text-systeme-alerte"}`} />
          ) : (
            <LoaderCircle aria-hidden="true" className={`size-5 shrink-0 animate-spin motion-reduce:animate-none ${sobre ? "text-[#000080]" : "text-systeme-lueur"}`} />
          )}
          {muet
            ? `Le Système ne répond pas pour le moment. ${vous ? "Réessayez" : "Réessaie"} dans quelques minutes.`
            : "Le Système se réveille : ça peut prendre jusqu'à une minute."}
        </p>
      )}
    </div>
  );
}
