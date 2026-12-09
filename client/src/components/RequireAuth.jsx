import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../store/auth.js';

/** Role guard: blocks a RIDER token from /captain and /admin routes on the client (server also enforces 403). */
export default function RequireAuth({ roles, children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (roles?.length && !roles.includes(user.role)) {
    const fallback = user.role === 'RIDER' ? '/rider' : user.role === 'CAPTAIN' ? '/captain' : '/admin';
    return <Navigate to={fallback} replace />;
  }
  return children ?? <Outlet />;
}
