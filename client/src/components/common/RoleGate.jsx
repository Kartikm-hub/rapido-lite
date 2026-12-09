import { useLayoutEffect } from 'react';
import { useAuthStore } from '../../store/useAuthStore';
import AuthPanel from './AuthPanel';
import Button from '../ui/Button';

export default function RoleGate({ role, title, children }) {
  const user = useAuthStore((s) => s.user); const signOut = useAuthStore((s) => s.signOut);
  const activeRole = useAuthStore((s) => s.role); const switchRole = useAuthStore((s) => s.switchRole);
  useLayoutEffect(() => { if (activeRole !== role) switchRole(role); }, [activeRole, role, switchRole]);
  if (!user || user.role !== role) return <AuthPanel role={role} title={title} />;
  return <div className="relative"><div className="mx-auto flex max-w-7xl items-center justify-between px-4 pt-3 text-sm"><span>Signed in as <b>{user.name}</b></span><Button variant="ghost" className="min-h-9 px-3" onClick={signOut}>Sign out</Button></div>{children}</div>;
}
