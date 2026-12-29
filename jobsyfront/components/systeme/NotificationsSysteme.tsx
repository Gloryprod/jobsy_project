"use client";

import { useEffect, type CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { ToastBar, Toaster, type Toast } from "react-hot-toast";
import { useMouvementReduit } from "@/lib/mouvement";
import { jouer } from "@/lib/son";
import { Coche } from "./Coche";

const OPTIONS = { duration: 6000 };

const TRAIT: Record<string, string> = {
  success: "var(--color-systeme-or)",
  error: "var(--color-systeme-alerte)",
};
// Administration (lot A6) : même mouvement, sur fond clair, aux couleurs de ses écrans
const TRAIT_SOBRE: Record<string, string> = { success: "#047857", error: "#b91c1c" };

/**
 * Notifications de tout le site (react-hot-toast), rendues une seule fois depuis app/layout.tsx.
 * Grammaire (lot A2) : habillées en message du Système, elles glissent depuis le haut et se tracent.
 * L'administration (lot A6) reçoit le même mouvement, en version sobre : fond clair et pas de son (D52).
 */
export function NotificationsSysteme() {
  const sobre = usePathname()?.startsWith("/dashboard/admin") ?? false;
  const reduit = useMouvementReduit();

  return (
    <Toaster position="top-right" toastOptions={OPTIONS}>
      {(t) => <NotificationSysteme t={t} reduit={reduit} sobre={sobre} />}
    </Toaster>
  );
}

function NotificationSysteme({ t, reduit, sobre }: { t: Toast; reduit: boolean; sobre: boolean }) {
  // Un son discret accompagne une erreur, s'il est activé (D54), hors de l'administration
  useEffect(() => {
    if (t.type === "error" && !sobre) jouer("erreur");
  }, [t.type, sobre]);

  const animation = reduit
    ? `${t.visible ? "systeme-fondu" : "systeme-fondu-sortie"} 150ms ease both`
    : t.visible
      ? `systeme-notification var(--duree-fenetre) var(--ease-systeme) both${t.type === "error" ? ", systeme-secousse 240ms ease-in-out var(--duree-fenetre)" : ""}`
      : "systeme-notification-sortie 180ms ease-in both";

  // Tant que react-hot-toast n'a pas mesuré la notification, il la garde invisible : l'animation attend
  const style = sobre
    ? ({
        "--systeme-trait": TRAIT_SOBRE[t.type] ?? "#000080",
        animation: t.height ? animation : undefined,
        border: "1px solid #e2e8f0",
        borderLeft: "4px solid var(--systeme-trait)",
        borderRadius: 8,
        background: "#fff",
        color: "#0f172a",
        boxShadow: "0 8px 24px rgb(15 23 42 / 0.12)",
        fontFamily: "var(--font-lisible)",
      } as CSSProperties)
    : ({
        "--systeme-trait": TRAIT[t.type] ?? "var(--color-systeme-lueur)",
        animation: t.height ? animation : undefined,
        border: "1px solid var(--systeme-trait)",
        borderRadius: 4,
        background: "linear-gradient(180deg, var(--color-systeme-panneau), var(--color-systeme-nuit))",
        color: "var(--color-systeme-texte)",
        boxShadow: "0 0 24px color-mix(in srgb, var(--systeme-trait) 30%, transparent)",
        fontFamily: "var(--font-lisible)",
      } as CSSProperties);

  return (
    <ToastBar toast={t} style={style}>
      {({ icon, message }) => (
        <>
          {t.type === "success" ? (
            <Coche className={sobre ? "text-[#047857]" : undefined} />
          ) : t.type === "error" ? (
            <TriangleAlert aria-hidden="true" className={`size-5 shrink-0 ${sobre ? "text-[#b91c1c]" : "text-systeme-alerte"}`} />
          ) : (
            icon
          )}
          {message}
        </>
      )}
    </ToastBar>
  );
}
