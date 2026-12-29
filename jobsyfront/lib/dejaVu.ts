/**
 * Ce que le candidat a déjà vu sur cet appareil (grands moments, lot A4) : une scène ne joue qu'une fois.
 * Des identifiants, une lettre de rang et les titres des quêtes affichées, jamais envoyés. Sans stockage (navigation privée stricte), tout compte comme déjà vu.
 */
const cleDe = (sujet: string, id: number | string) => `jobsy:vu:${id}:${sujet}`;

/** null : rien de noté encore ; undefined : stockage refusé. */
export function lireVu<T>(sujet: string, id: number | string): T | null | undefined {
  try {
    const brut = localStorage.getItem(cleDe(sujet, id));
    return brut === null ? null : (JSON.parse(brut) as T);
  } catch {
    return undefined;
  }
}

export function noterVu(sujet: string, id: number | string, valeur: unknown): void {
  try {
    localStorage.setItem(cleDe(sujet, id), JSON.stringify(valeur));
  } catch {
    // Stockage refusé : la scène ne sera pas jouée
  }
}

const TRENTE_JOURS = 30 * 24 * 60 * 60 * 1000;

/**
 * Les éléments pas encore vus. À la première visite sur cet appareil, seulement ceux des 30 derniers jours :
 * un ancien candidat ne revoit pas tout son passé.
 */
export function pasEncoreVus<E extends { id: number; date?: string | null }>(
  elements: E[],
  vus: number[] | null | undefined,
  maintenant = Date.now(),
): E[] {
  if (vus === undefined) return [];
  if (Array.isArray(vus)) return elements.filter((e) => !vus.includes(e.id));
  return elements.filter((e) => {
    const date = new Date(e.date ?? "").getTime();
    return !Number.isNaN(date) && maintenant - date < TRENTE_JOURS;
  });
}
