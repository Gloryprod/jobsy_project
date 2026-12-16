"use client";

import type { ComponentProps } from "react";
import { useRouter } from "next/navigation";
import { LienSysteme } from "@/components/systeme";
import { jouer } from "@/lib/son";
import { plonger } from "./plongeon";

/** Un LienSysteme qui plonge d'abord dans le portail de l'accueil (300 ms), puis change de page. */
export function LienPortail({ onClick, ...props }: ComponentProps<typeof LienSysteme>) {
  const router = useRouter();

  return (
    <LienSysteme
      {...props}
      onClick={(e) => {
        onClick?.(e);
        // Nouvel onglet, clic du milieu, ou pas de scène animée : le lien garde son comportement normal
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !plonger()) return;
        e.preventDefault();
        jouer("portail");
        window.setTimeout(() => router.push(String(props.href)), 300);
      }}
    />
  );
}
