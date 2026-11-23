import { api } from './api';
import type { Page, Reservation, ReservationInput, ReservationParams } from '../types';
const payload = (r: ReservationInput): ReservationInput => ({
  clientId: Number(r.clientId),
  chambreId: Number(r.chambreId),
  dateArrivee: r.dateArrivee,
  dateDepart: r.dateDepart,
  ...(r.statut ? { statut: r.statut } : {}),
});
export const reservationService = {
  list: async (params: ReservationParams = {}, signal?: AbortSignal) =>
    (await api.get<Page<Reservation>>('/reservations', { params, signal })).data,
  get: async (id: number) => (await api.get<Reservation>(`/reservations/${id}`)).data,
  create: async (data: ReservationInput) =>
    (await api.post<Reservation>('/reservations', payload(data))).data,
  update: async (id: number, data: ReservationInput) =>
    (await api.put<Reservation>(`/reservations/${id}`, payload(data))).data,
  cancel: async (id: number) =>
    (await api.patch<Reservation>(`/reservations/${id}/annulation`)).data,
};
