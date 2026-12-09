import { create } from 'zustand';
import api, { getToken, setSession, clearSession, USER_KEY } from '../lib/api.js';
import { connectSocket, disconnectSocket } from '../lib/socket.js';

const cachedUser = (() => {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
  } catch {
    return null;
  }
})();

export const useAuth = create((set, get) => ({
  user: cachedUser,
  captain: null,
  token: getToken(),
  loading: false,
  bootstrapped: false,

  login: async (email, password) => {
    set({ loading: true });
    try {
      const data = await api.post('/auth/login', { email, password });
      setSession(data.token, data.user);
      set({ user: data.user, captain: data.captain, token: data.token });
      connectSocket(data.token);
      return data;
    } finally {
      set({ loading: false });
    }
  },

  register: async (payload) => {
    set({ loading: true });
    try {
      const data = await api.post('/auth/register', payload);
      setSession(data.token, data.user);
      set({ user: data.user, token: data.token, captain: null });
      connectSocket(data.token);
      return data;
    } finally {
      set({ loading: false });
    }
  },

  bootstrap: async () => {
    const token = getToken();
    if (!token) {
      set({ bootstrapped: true });
      return null;
    }
    try {
      const data = await api.get('/auth/me');
      setSession(null, data.user);
      set({ user: data.user, captain: data.captain, token });
      connectSocket(token);
      return data;
    } catch (err) {
      if (err.code === 'UNAUTHENTICATED') {
        clearSession();
        set({ user: null, token: null, captain: null });
      }
      return null;
    } finally {
      set({ bootstrapped: true });
    }
  },

  refresh: async () => {
    if (!get().user) return null;
    const data = await api.get('/auth/me');
    set({ user: data.user, captain: data.captain });
    return data;
  },

  logout: () => {
    clearSession();
    disconnectSocket();
    set({ user: null, token: null, captain: null, bootstrapped: true });
  },
}));

export default useAuth;
