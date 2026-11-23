import { z } from 'zod';
export const loginSchema = z.object({
  email: z.string().trim().email('Saisissez un email valide.').max(254),
  password: z.string().min(1, 'Saisissez votre mot de passe.').max(72),
});
export const clientSchema = z.object({
  nom: z.string().trim().min(1, 'Le nom est obligatoire.').max(100),
  prenom: z.string().trim().min(1, 'Le prénom est obligatoire.').max(100),
  telephone: z
    .string()
    .trim()
    .regex(/^[+0-9() .-]{6,30}$/, 'Saisissez un numéro de téléphone valide.'),
  email: z.string().trim().email('Saisissez un email valide.').max(254),
});
export const roomSchema = z.object({
  numero: z.string().trim().min(1, 'Le numéro est obligatoire.').max(30),
  type: z.enum(['SIMPLE', 'DOUBLE', 'SUITE']),
  prix: z
    .number({ invalid_type_error: 'Saisissez un prix.' })
    .positive('Le prix doit être positif.')
    .max(9999999999.99)
    .refine((v) => Math.abs(v * 100 - Math.round(v * 100)) < 0.0001, 'Deux décimales maximum.'),
  etat: z.enum(['DISPONIBLE', 'MAINTENANCE']),
});
export function validPeriod(start: string, end: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(start) &&
    /^\d{4}-\d{2}-\d{2}$/.test(end) &&
    end > start &&
    (Date.parse(end) - Date.parse(start)) / 86400000 <= 3660
  );
}
export const reservationSchema = z
  .object({
    clientId: z.number().positive('Choisissez un client.'),
    chambreId: z.number().positive('Choisissez une chambre.'),
    dateArrivee: z.string().min(1, 'Indiquez l’arrivée.'),
    dateDepart: z.string().min(1, 'Indiquez le départ.'),
    statut: z.enum(['CONFIRMEE', 'REFUSEE']).optional(),
  })
  .refine((d) => validPeriod(d.dateArrivee, d.dateDepart), {
    path: ['dateDepart'],
    message: 'Le départ doit suivre l’arrivée (3660 nuits maximum).',
  });
