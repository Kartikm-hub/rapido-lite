const parseCenter = (value) => {
  const [lat, lng] = String(value).split(',').map(Number);
  return Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : [27.4924, 77.6737];
};

export const config = {
  apiUrl: import.meta.env.VITE_API_URL || 'http://localhost:5000',
  socketUrl: import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000',
  serviceCenter: parseCenter(import.meta.env.VITE_SERVICE_CENTER || '27.4924,77.6737'),
  tileUrl: import.meta.env.VITE_OSM_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
};
