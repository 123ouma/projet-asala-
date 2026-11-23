import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { toast } from 'sonner';
import type { User } from '../types';
import { authService } from '../services/authService';
import { errorMessage, setAccessToken } from '../services/api';

interface AuthState {
  user: User | null;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
}
const AuthContext = createContext<AuthState | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const clear = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    clearTimeout(timer.current);
  }, []);
  useEffect(() => {
    const expire = () => {
      clear();
      toast.info('Votre session a expiré. Connectez-vous à nouveau.');
    };
    window.addEventListener('asala:session-expired', expire);
    return () => {
      window.removeEventListener('asala:session-expired', expire);
      clearTimeout(timer.current);
    };
  }, [clear]);
  const login = async (email: string, password: string) => {
    const session = await authService.login({ email, password });
    setAccessToken(session.accessToken);
    try {
      const profile = await authService.me();
      if (profile.role !== 'RECEPTIONNISTE' && profile.role !== 'DIRECTION')
        throw new Error('Rôle non pris en charge.');
      setUser(profile);
      clearTimeout(timer.current);
      timer.current = setTimeout(
        () => window.dispatchEvent(new Event('asala:session-expired')),
        Math.max(0, Date.parse(session.expiresAt) - Date.now()),
      );
      return profile;
    } catch (error) {
      clear();
      throw error;
    }
  };
  const logout = async () => {
    try {
      await authService.logout();
    } catch (error) {
      toast.warning(`Session locale fermée. ${errorMessage(error)}`);
    } finally {
      clear();
    }
  };
  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('AuthProvider absent');
  return value;
}
