import { Polyline } from 'react-leaflet';
import { toGeoJsonCoords } from '../lib/geo.js';

/** Accepts GeoJSON LineString coordinates ([lng,lat]) or a [[lat,lng]] array. */
export default function RoutePolyline({ geometry, positions, color = '#2563EB', weight = 5 }) {
  const coords =
    geometry?.coordinates?.length
      ? geometry.coordinates.map(([lng, lat]) => [lat, lng])
      : toGeoJsonCoords(positions || []);
  if (!coords.length) return null;
  return <Polyline positions={coords} pathOptions={{ color, weight, opacity: 0.85 }} />;
}
