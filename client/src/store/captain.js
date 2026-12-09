import { create } from 'zustand';
import api from '../lib/api.js';

export const useCaptain = create((set, get) => ({
  profile: null,
  offers: [],
  earnings: null,
  loading: false,
  error: null,

  fetchMe: async () => {
    const data = await api.get('/captains/me');
    set({ profile: data.captain });
    return data.captain;
  },

  onboard: async (formData) => {
    set({ loading: true });
    try {
      const data = await api.post('/captains/onboard', formData, {
        headers: formData instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : {},
      });
      set({ profile: data.captain });
      return data;
    } finally {
      set({ loading: false });
    }
  },

  setStatus: async (status) => {
    const data = await api.patch('/captains/me/status', { status });
    set((s) => ({ profile: s.profile ? { ...s.profile, ...data } : data }));
    return data;
  },

  fetchEarnings: async () => {
    const earnings = await api.get('/captains/me/earnings');
    set({ earnings });
    return earnings;
  },

  pushOffer: (offer) => set((s) => ({ offers: [offer, ...s.offers.filter((o) => o.offerId !== offer.offerId)] })),
  dropOffer: (offerId) => set((s) => ({ offers: s.offers.filter((o) => o.offerId !== offerId) })),
  clearOffers: () => set({ offers: [] }),
}));

export default useCaptain;
