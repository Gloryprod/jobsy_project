import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import { debutAttente, finAttente } from "./attenteApi";

// Racine du back Laravel (.env.local : NEXT_PUBLIC_API_URL=https://api.jobsy.bj), sans /api :
// c'est la convention du reste du front (`${NEXT_PUBLIC_API_URL}/storage/...`). Un /api final est toléré.
// Avec l'API servie sous le domaine du front (D43, API_ORIGIN dans next.config.ts), NEXT_PUBLIC_API_URL=/ :
// la racine devient vide et les appels partent vers /api et /storage sur le même domaine.
export const API_ROOT = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/+$/, "").replace(/\/api$/, "");
export const API_URL = `${API_ROOT}/api`;
// Fichiers publics (logos, CV, diplômes, leçons) servis par Laravel sous /storage.
// Les contrats n'y sont plus : ils se téléchargent par l'API, après connexion (lib/contrats.ts).
export const STORAGE_URL = `${API_ROOT}/storage`;

/**
 * Authentification par cookies httpOnly posés par l'API (access_token, refresh_token) :
 * le front ne lit ni ne stocke jamais les tokens, un script injecté ne peut donc pas les voler.
 * withCredentials envoie les cookies ; X-Requested-With est exigé par l'API pour les accepter (protection CSRF).
 */
const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    Accept: "application/json",
    'X-Requested-With': 'XMLHttpRequest',
    'Content-Type': 'application/json'
  },
});

// Anciennes versions : tokens stockés en localStorage. On les efface, ils ne servent plus.
if (typeof window !== "undefined") {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
}

// Une 401 sur ces routes est une vraie réponse (mauvais mot de passe...), pas une session expirée
const NO_REFRESH_PATHS = ["/login", "/register", "/refresh", "/forgot-password", "/reset-password", "/logout"];

type RetriableRequest = InternalAxiosRequestConfig & { _retry?: boolean };

/** Session refusée par l'API (401) : seul cas où l'on renvoie à la connexion. Réseau coupé, API qui se réveille
 * ou erreur du serveur ne disent rien de la session : la requête échoue, la personne reste connectée. */
export const estSessionRefusee = (erreur: unknown) => axios.isAxiosError(erreur) && erreur.response?.status === 401;

// Bandeau d'attente. Enregistré avant le renouvellement de session : une 401 rejouée compte comme une nouvelle requête
api.interceptors.request.use(debutAttente);
api.interceptors.response.use(
  (response) => {
    finAttente(response.config);
    return response;
  },
  (error: AxiosError) => {
    finAttente(error.config);
    return Promise.reject(error);
  }
);

let refreshPromise: Promise<void> | null = null;

// Un seul appel /refresh à la fois : les requêtes en échec simultanées attendent le même renouvellement
const refreshSession = () => {
  refreshPromise ??= axios
    .post(`${API_URL}/refresh`, {}, {
      withCredentials: true,
      headers: { Accept: "application/json", 'X-Requested-With': 'XMLHttpRequest' },
    })
    .then(() => undefined)
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
};

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetriableRequest | undefined;
    const path = originalRequest?.url ?? "";

    // ⛔ Session expirée : on renouvelle via le cookie refresh_token puis on rejoue la requête
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !NO_REFRESH_PATHS.some((p) => path.startsWith(p))
    ) {
      originalRequest._retry = true;

      try {
        await refreshSession();
        return api(originalRequest);
      } catch (refreshError) {
        // 🚪 Logout forcé, seulement si l'API refuse le renouvellement
        if (estSessionRefusee(refreshError) && typeof window !== "undefined" && window.location.pathname !== "/login") {
          window.location.href = "/login";
        }

        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
