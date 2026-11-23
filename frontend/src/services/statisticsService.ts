import { api } from './api';
import type { Kpi, Occupation, Period } from '../types';
export const statisticsService = {
  kpi: async (date?: string, signal?: AbortSignal) =>
    (await api.get<Kpi>('/statistiques/kpi', { params: { date }, signal })).data,
  occupation: async (period: Period, signal?: AbortSignal) =>
    (await api.get<Occupation>('/statistiques/occupation', { params: period, signal })).data,
  charts: async (period: Period, signal?: AbortSignal) =>
    (await api.get<Occupation>('/statistiques/graphiques', { params: period, signal })).data,
};
