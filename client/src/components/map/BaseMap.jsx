import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { config } from '../../utils/config';

/** Round pin built from a divIcon so no image assets are needed. */
export const pinIcon = (color = '#FFD400') =>
  L.divIcon({
    className: 'rl-pin',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    html: `<div style="width:28px;height:28px;border-radius:50%;background:${color};border:4px solid #111;box-shadow:0 2px 8px rgba(0,0,0,.35)"></div>`,
  });

/** Reusable Leaflet map. Children (markers, polylines) render inside the MapContainer. */
export default function BaseMap({ center = config.serviceCenter, zoom = 13, className = 'h-full w-full', children }) {
  return (
    <MapContainer center={center} zoom={zoom} className={className} zoomControl={false} scrollWheelZoom>
      <TileLayer
        url={config.tileUrl}
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
      />
      {children}
    </MapContainer>
  );
}

export const ServiceCentreMarker = () => (
  <Marker position={config.serviceCenter} icon={pinIcon()}>
    <Popup>Service area centre</Popup>
  </Marker>
);
