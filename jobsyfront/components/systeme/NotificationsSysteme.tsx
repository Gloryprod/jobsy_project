"use client";

import { useEffect, type CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { ToastBar, Toaster, type Toast } from "react-hot-toast";
import { useMouvementReduit } from "@/lib/mouvement";
import { jouer } from "@/lib/son";

const OPTIONS = { duration: 6000 };

const TRAIT: Record<string, string> = {
  success: "var(--color-systeme-or)",
  error: "var(--color-systeme-alerte)",
};

/**
 * Notifications de tout le site (react-hot-toast), rendues une seule fois depuis app/layout.tsx.
 * Grammaire (lot A2) : habillées en message du Système, elles glissent depuis le haut et se tracent.
 * L'administration garde l'apparence d'origine jusqu'au lot A6.
 */
export function NotificationsSysteme() {
  const sobre = usePathname()?.startsWith("/dashboard/admin") ?? false;
  const reduit = useMouvementReduit();

  if (sobre) return <Toaster position="top-right" toastOptions={{ ...OPTIONS, style: { borderRadius: "10px" } }} />;

  return (
    <Toaster position="top-right" toastOptions={OPTIONS}>
      {(t) => <NotificationSysteme t={t} reduit={reduit} />}
    </Toaster>
  );
}

function NotificationSysteme({ t, reduit }: { t: Toast; reduit: boolean }) {
  // Un son discret accompagne une erreur, s'il est activé (D54)
  useEffect(() => {
    if (t.type === "error") jouer("erreur");
  }, [t.type]);

  const animation = reduit
    ? `${t.visible ? "systeme-fondu" : "systeme-fondu-sortie"} 150ms ease both`
    : t.visible
      ? `systeme-notification var(--duree-fenetre) var(--ease-systeme) both${t.type === "error" ? ", systeme-secousse 240ms ease-in-out var(--duree-fenetre)" : ""}`
      : "systeme-notification-sortie 180ms ease-in both";

  const style = {
    "--systeme-trait": TRAIT[t.type] ?? "var(--color-systeme-lueur)",
    // Tant que react-hot-toast n'a pas mesuré la notification, il la garde invisible : l'animation attend
    animation: t.height ? animation : undefined,
    border: "1px solid var(--systeme-trait)",
    borderRadius: 4,
    background: "linear-gradient(180deg, var(--color-systeme-panneau), var(--color-systeme-nuit))",
    color: "var(--color-systeme-texte)",
    boxShadow: "0 0 24px color-mix(in srgb, var(--systeme-trait) 30%, transparent)",
    fontFamily: "var(--font-lisible)",
  } as CSSProperties;

  return (
    <ToastBar toast={t} style={style}>
      {({ icon, message }) => (
        <>
          {t.type === "success" ? (
            <svg viewBox="0 0 24 24" aria-hidden="true" className="systeme-coche size-5 shrink-0 text-systeme-or">
              <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : t.type === "error" ? (
            <TriangleAlert aria-hidden="true" className="size-5 shrink-0 text-systeme-alerte" />
          ) : (
            icon
          )}
          {message}
        </>
      )}
    </ToastBar>
  );
}
