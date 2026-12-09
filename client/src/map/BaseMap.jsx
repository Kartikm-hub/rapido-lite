import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';

function MapController({ center, zoom, bounds, onReady }) {
  const map = useMap();
  useEffect(() => {
    if (onReady) onReady(map);
    setTimeout(() => map.invalidateSize(), 120);
  }, [map, onReady]);
  useEffect(() => {
    if (bounds?.length >= 2) map.fitBounds(bounds, { padding: [56, 56], maxZoom: 16 });
    else if (center) map.setView([center.lat, center.lng], zoom ?? map.getZoom());
  }, [map, center, zoom, bounds]);
  return null;
}

/** OSM tiles, 100dvh container, imperative `onReady(map)` for invalidateSize after sheets move. */
export default function BaseMap({
  center = { lat: 27.4924, lng: 77.6737 },
  zoom = 14,
  bounds = null,
  onReady,
  children,
  className = 'h-full w-full',
}) {
  return (
    <MapContainer center={[center.lat, center.lng]} zoom={zoom} zoomControl={false} className={className}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <MapController center={center} zoom={zoom} bounds={bounds} onReady={onReady} />
      {children}
    </MapContainer>
  );
}
