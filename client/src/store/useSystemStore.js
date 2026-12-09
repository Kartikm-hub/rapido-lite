import { create } from 'zustand';

/** Live status of the three moving parts: API, database, realtime socket. */
export const useSystemStore = create((set) => ({
  api: 'checking',     // checking | up | down
  db: 'checking',      // checking | connected | disconnected | not_configured | connecting
  socket: 'checking',  // checking | up | down
  checkedAt: null,
  set: (patch) => set({ ...patch, checkedAt: Date.now() }),
}));
