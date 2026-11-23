import { api } from './api';
import type { AuthResponse, User } from '../types';
export const authService = {
  login: async (credentials: { email: string; password: string }) =>
    (await api.post<AuthResponse>('/auth/login', credentials)).data,
  me: async () => (await api.get<User>('/auth/me')).data,
  logout: async () => {
    await api.post('/auth/logout');
  },
};
