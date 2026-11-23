import axios from 'axios';
import { toast } from 'sonner';

let token: string | null = null;
export function setAccessToken(value: string | null) {
  token = value;
}
export function serializeParams(params: Record<string, unknown>): string {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    (Array.isArray(value) ? value : [value]).forEach((v) => query.append(key, String(v)));
  });
  return query.toString();
}
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8081/api',
  timeout: 20000,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  paramsSerializer: { serialize: serializeParams },
});
api.interceptors.request.use((config) => {
  if (token && config.url !== '/auth/login') config.headers.Authorization = `Bearer ${token}`;
  return config;
});
api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error)) {
      if (token && error.response?.status === 401 && error.config?.url !== '/auth/login') {
        setAccessToken(null);
        window.dispatchEvent(new Event('asala:session-expired'));
      }
      if (error.response?.status === 403) toast.error('Votre rôle ne permet pas cette action.');
    }
    return Promise.reject(error);
  },
);
export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message: unknown = error.response?.data?.message;
    if (typeof message === 'string') return message;
    if (error.code === 'ECONNABORTED')
      return 'Le serveur met trop de temps à répondre. Vérifiez le résultat avant de renouveler une opération.';
    if (!error.response)
      return 'Connexion au serveur impossible. Vérifiez que le backend est démarré, puis réessayez.';
    return `La demande a échoué (${error.response.status}). Réessayez dans un instant.`;
  }
  return error instanceof Error ? error.message : 'Une erreur inattendue est survenue.';
}
