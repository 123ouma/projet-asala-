import { api } from './api';
import type { Period, Report } from '../types';
export const reportService = {
  occupation: async (period: Period, signal?: AbortSignal) =>
    (await api.get<Report>('/rapports/occupation', { params: period, signal })).data,
};
