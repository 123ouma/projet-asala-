import { api } from './api';
import type { ListParams, Page, Room, RoomInput, RoomParams, StayPeriod } from '../types';
const payload = (r: RoomInput): RoomInput => ({
  numero: r.numero,
  type: r.type,
  prix: Number(r.prix),
  etat: r.etat,
});
export const chambreService = {
  list: async (params: RoomParams = {}, signal?: AbortSignal) =>
    (await api.get<Page<Room>>('/chambres', { params, signal })).data,
  available: async (dates: StayPeriod, params: ListParams = {}, signal?: AbortSignal) =>
    (
      await api.get<Page<Room>>('/chambres/disponibles', {
        params: { ...dates, ...params },
        signal,
      })
    ).data,
  get: async (id: number) => (await api.get<Room>(`/chambres/${id}`)).data,
  create: async (data: RoomInput) => (await api.post<Room>('/chambres', payload(data))).data,
  update: async (id: number, data: RoomInput) =>
    (await api.put<Room>(`/chambres/${id}`, payload(data))).data,
  remove: async (id: number) => {
    await api.delete(`/chambres/${id}`);
  },
};
