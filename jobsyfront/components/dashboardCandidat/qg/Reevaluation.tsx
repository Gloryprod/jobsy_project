"use client";

import { useState } from "react";
import { mutate } from "swr";
import api from "@/lib/api";
import { BoutonSysteme, ChiffreSysteme, EmblemeRang, FenetreSysteme, LienSysteme, PortailMini, useScene } from "@/components/systeme";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useNotifications, type AppNotification } from "@/hooks/useNotifications";
import { formaterXp, RANGS_PAR_DEFAUT } from "@/lib/progression";

export const promotionsNonLues = (notifications: AppNotification[]) =>
  notifications.filter((n) => !n.read_at && n.data.type === "rank_promoted" && typeof n.data.rank === "string");

/**
 * La réévaluation de rang : une fenêtre du Système s'ouvre une seule fois quand le rang a vraiment changé
 * (notification rank_promoted de l'API, RankPromotedNotification). La fermer marque la notification comme lue.
 * Grand moment (lot A4) : l'ancien emblème se dissout, le nouveau se forge, l'XP compte et les portails ouverts s'allument.
 */
export function Reevaluation() {
  const { notifications } = useNotifications();
  const [fermee, setFermee] = useState(false);

  // Plusieurs promotions non lues : une seule fenêtre, du premier rang au dernier
  const promotions = promotionsNonLues(notifications).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const [ref, enScene] = useScene<HTMLDivElement>(!fermee && promotions.length > 0, "rang");
  if (fermee || promotions.length === 0) return null;

  const ancien = promotions[0].data.previous_rank;
  const derniere = promotions[promotions.length - 1].data;
  const rang = String(derniere.rank);
  const seuilAncien = RANGS_PAR_DEFAUT.find((r) => r.rank === ancien)?.points ?? 0;
  const portailsOuverts = RANGS_PAR_DEFAUT.slice(0, RANGS_PAR_DEFAUT.findIndex((r) => r.rank === rang) + 1);
  // Pendant la scène, Échap ou un toucher à côté passe à l'état final ; la fenêtre ne se ferme qu'ensuite
  const garderOuverte = (e: Event) => enScene && e.preventDefault();

  const fermer = () => {
    setFermee(true);
    // En cas d'échec, la fenêtre reviendra à la prochaine visite
    void Promise.allSettled(promotions.map((n) => api.patch(`/candidat/notifications/${n.id}/read`))).then(() => mutate("/notifications"));
  };

  return (
    <Dialog open onOpenChange={(ouvert) => !ouvert && fermer()}>
      <DialogContent showCloseButton={false} onEscapeKeyDown={garderOuverte} onPointerDownOutside={garderOuverte} className="gap-0 border-0 bg-transparent p-0 shadow-none sm:max-w-md">
        <FenetreSysteme ref={ref} data-scene={enScene} etiquette="Réévaluation" ton="recompense" className="justify-items-center gap-4 text-center">
          <div className="flex items-center gap-4">
            {typeof ancien === "string" && (
              <>
                <EmblemeRang rang={ancien} taille="md" className="systeme-dissolution opacity-60" />
                <span aria-hidden="true" className="font-systeme text-2xl text-systeme-or">
                  →
                </span>
              </>
            )}
            <EmblemeRang rang={rang} taille="lg" forge />
          </div>
          <DialogTitle className="font-systeme text-2xl leading-tight font-bold text-balance text-systeme-texte">Tu passes au rang {rang}</DialogTitle>
          <DialogDescription className="text-systeme-attenue">
            {typeof derniere.score === "number" ? (
              <>
                Avec {enScene ? <ChiffreSysteme valeur={derniere.score} depuis={Math.min(seuilAncien, derniere.score)} delai={400} format={formaterXp} /> : formaterXp(derniere.score)}{" "}
                d&apos;expérience réelle, tu{" "}
              </>
            ) : (
              "Tu "
            )}
            {typeof ancien === "string" ? `quittes le rang ${ancien}. ` : "montes de rang. "}
            Les missions de rang {rang} te sont ouvertes.
          </DialogDescription>
          <span aria-hidden="true" className="systeme-allumage flex gap-2.5">
            {portailsOuverts.map((r) => (
              <PortailMini key={r.rank} couleur={r.code_hexa ?? undefined} className="size-8 font-systeme text-sm font-bold text-white">
                {r.rank}
              </PortailMini>
            ))}
          </span>
          <div className="flex flex-wrap justify-center gap-2.5">
            <BoutonSysteme onClick={fermer}>Continuer</BoutonSysteme>
            <LienSysteme href="/dashboard/candidats/missions" variante="contour" onClick={fermer}>
              Voir les missions
            </LienSysteme>
          </div>
        </FenetreSysteme>
      </DialogContent>
    </Dialog>
  );
}
