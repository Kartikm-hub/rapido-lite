import { useEffect } from 'react';
import { getHealth } from '../services/api';
import { getSocket, pingSocket } from '../services/socket';
import { useSystemStore } from '../store/useSystemStore';

const INTERVAL_MS = 15000;

export function useSystemStatus() {
  const state = useSystemStore();

  useEffect(() => {
    let alive = true;
    const socket = getSocket();
    if (!socket.connected) socket.connect();

    const check = async () => {
      const patch = {};
      try {
        const health = await getHealth();
        patch.api = 'up';
        patch.db = health.db;
      } catch {
        patch.api = 'down';
        patch.db = 'disconnected';
      }
      // Wait for the handshake/ack instead of reporting a false failure while the
      // initial websocket connection is still being established.
      patch.socket = (await pingSocket(socket)) ? 'up' : 'down';
      if (alive) useSystemStore.getState().set(patch);
    };

    check();
    const timer = setInterval(check, INTERVAL_MS);
    return () => { alive = false; clearInterval(timer); };
  }, []);

  return state;
}
