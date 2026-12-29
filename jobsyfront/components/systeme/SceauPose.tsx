"use client";

import type { NomSon } from "@/lib/son";
import { SceauSysteme } from "./SceauSysteme";
import { useScene } from "./useScene";

/** Le sceau qui s'imprime une fois (grand moment), puis reste posé. `active` à faux : il est déjà posé. */
export function SceauPose({ active = true, son = "sceau" }: { active?: boolean; son?: NomSon }) {
  const [ref, enScene] = useScene<HTMLSpanElement>(active, son);
  return (
    <span ref={ref} data-scene={enScene || undefined} className="shrink-0">
      <SceauSysteme />
    </span>
  );
}
