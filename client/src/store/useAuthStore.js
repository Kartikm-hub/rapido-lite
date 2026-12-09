import { create } from 'zustand';

function readStorage() {
  try {
    const active = JSON.parse(localStorage.getItem('rapido-session') || 'null');
    const sessions = JSON.parse(localStorage.getItem('rapido-sessions') || '{}');
    if (active?.user?.role && !sessions[active.user.role]) sessions[active.user.role] = active;
    const role = localStorage.getItem('rapido-active-role') || active?.user?.role || null;
    const session = sessions[role] || active;
    return { sessions, role: session?.user?.role || role, token: session?.token || null, user: session?.user || null };
  } catch { return { sessions: {}, role: null, token: null, user: null }; }
}

const initial = readStorage();
export const useAuthStore = create((set, get) => ({
  ...initial,
  switchRole: (role) => {
    const session = get().sessions[role] || null;
    localStorage.setItem('rapido-active-role', role);
    if (session) localStorage.setItem('rapido-session', JSON.stringify(session));
    else localStorage.removeItem('rapido-session');
    set({ role, token: session?.token || null, user: session?.user || null });
  },
  setSession: (session) => {
    const role = session.user.role; const sessions = { ...get().sessions, [role]: session };
    localStorage.setItem('rapido-sessions', JSON.stringify(sessions));
    localStorage.setItem('rapido-session', JSON.stringify(session));
    localStorage.setItem('rapido-active-role', role);
    set({ sessions, role, token: session.token, user: session.user });
  },
  setUser: (user) => {
    const current = get(); const session = current.sessions[current.role];
    if (session) { const updated = { ...session, user }; const sessions = { ...current.sessions, [current.role]: updated }; localStorage.setItem('rapido-sessions', JSON.stringify(sessions)); localStorage.setItem('rapido-session', JSON.stringify(updated)); set({ sessions, user }); }
    else set({ user });
  },
  signOut: () => {
    const current = get(); const sessions = { ...current.sessions }; delete sessions[current.role];
    localStorage.setItem('rapido-sessions', JSON.stringify(sessions)); localStorage.removeItem('rapido-session');
    set({ sessions, token: null, user: null });
  },
}));

if (typeof window !== 'undefined') window.addEventListener('rapido:session-expired', () => useAuthStore.getState().signOut());
