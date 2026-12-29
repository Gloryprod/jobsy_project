import { cn } from "@/lib/utils";

/** Coche qui se trace à l'apparition (grammaire, lot A2). */
export function Coche({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("systeme-coche size-5 shrink-0 text-systeme-or", className)}>
      <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
