import { Navigate, Outlet } from 'react-router-dom';
import type { Role } from '../types';
import { useAuth } from '../contexts/AuthContext';
export function ProtectedRoute({ role }: { role: Role }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/connexion" replace />;
  if (user.role !== role) return <Navigate to="/acces-interdit" replace />;
  return <Outlet />;
}
