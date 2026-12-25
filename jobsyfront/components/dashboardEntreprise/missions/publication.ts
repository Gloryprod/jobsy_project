/**
 * La mission tout juste publiée, du formulaire à la liste, où sa scène se joue (lot A5). En mémoire seulement : un rechargement
 * de la page l'oublie, donc la scène ne rejoue pas.
 */
let publication: { titre: string; relance: boolean } | null = null;

export function noterPublication(titre: string, relance: boolean) {
  publication = { titre, relance };
}

export const lirePublication = () => publication;

export function oublierPublication() {
  publication = null;
}
