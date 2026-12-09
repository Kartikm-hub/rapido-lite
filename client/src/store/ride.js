import { create } from 'zustand';
import api from '../lib/api.js';

const ACTIVE = ['REQUESTED', 'ACCEPTED', 'ARRIVED', 'STARTED'];

export const useRide = create((set, get) => ({
  estimate: null,
  currentRide: null,
  history: [],
  loading: false,
  error: null,

  getEstimate: async ({ pickup, drop, paymentMethod = 'WALLET' }) => {
    set({ loading: true, error: null });
    try {
      const estimate = await api.post('/fares/estimate', { pickup, drop, paymentMethod });
      set({ estimate });
      return estimate;
    } catch (err) {
      set({ error: err });
      throw err;
    } finally {
      set({ loading: false });
    }
  },

  bookRide: async ({ estimateId, paymentMethod = 'WALLET' }) => {
    set({ loading: true, error: null });
    try {
      const ride = await api.post('/rides', { estimateId, paymentMethod });
      set({ currentRide: ride });
      return ride;
    } catch (err) {
      set({ error: err });
      throw err;
    } finally {
      set({ loading: false });
    }
  },

  fetchRide: async (id) => {
    const ride = await api.get(`/rides/${id}`);
    set({ currentRide: ride });
    return ride;
  },

  fetchActive: async () => {
    try {
      const ride = await api.get('/rides/active');
      set({ currentRide: ride && ACTIVE.includes(ride.status) ? ride : null });
      return ride;
    } catch (err) {
      if (err.code === 'NOT_FOUND') set({ currentRide: null });
      return null;
    }
  },

  fetchHistory: async (page = 1) => {
    const data = await api.get('/rides', { params: { page, limit: 20 } });
    set({ history: data.items || data.rides || data, });
    return data;
  },

  cancelRide: async (id, reason) => {
    const ride = await api.post(`/rides/${id}/cancel`, { reason });
    set({ currentRide: ride });
    return ride;
  },

  rateRide: async (id, stars, comment = '') => api.post(`/rides/${id}/rating`, { stars, comment }),

  shareRide: async (id) => api.post(`/rides/${id}/share`),

  setCurrentRide: (ride) => set({ currentRide: ride }),

  patchCurrentRide: (patch) =>
    set((s) => ({ currentRide: s.currentRide ? { ...s.currentRide, ...patch } : s.currentRide })),

  reset: () => set({ estimate: null, currentRide: null, error: null }),
}));

export default useRide;
