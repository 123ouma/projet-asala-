import { api } from './api';
import type { Client, ClientInput, ListParams, Page } from '../types';
export const clientService = {
  list: async (params: ListParams = {}, signal?: AbortSignal) =>
    (await api.get<Page<Client>>('/clients', { params, signal })).data,
  search: async (keyword: string, params: ListParams = {}, signal?: AbortSignal) =>
    (await api.get<Page<Client>>('/clients/recherche', { params: { ...params, keyword }, signal }))
      .data,
  get: async (id: number) => (await api.get<Client>(`/clients/${id}`)).data,
  create: async (data: ClientInput) =>
    (
      await api.post<Client>('/clients', {
        nom: data.nom,
        prenom: data.prenom,
        telephone: data.telephone,
        email: data.email,
      })
    ).data,
  update: async (id: number, data: ClientInput) =>
    (
      await api.put<Client>(`/clients/${id}`, {
        nom: data.nom,
        prenom: data.prenom,
        telephone: data.telephone,
        email: data.email,
      })
    ).data,
  remove: async (id: number) => {
    await api.delete(`/clients/${id}`);
  },
};
