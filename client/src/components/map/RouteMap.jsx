import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { config } from '../../utils/config';
import { pinIcon } from './BaseMap';

function pointForMap(point) {
  if (!point || point.lat == null || point.lng == null || point.lat === '' || point.lng === '') return null;
  const lat = Number(point.lat); const lng = Number(point.lng);
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? [lat, lng] : null;
}

function Viewport({ pickup, destination }) {
  const map = useMap();
  useEffect(() => {
    const points = [pointForMap(pickup), pointForMap(destination)].filter(Boolean);
    if (points.length === 2) map.fitBounds(points, { padding: [48, 48], maxZoom: 15 });
    else if (points.length) map.setView(points[0], 14);
  }, [map, pickup?.lat, pickup?.lng, destination?.lat, destination?.lng]);
  return null;
}
function ClickPicker({ enabled, onPick }) { useMapEvents({ click(e) { if (enabled) onPick({ lat: e.latlng.lat, lng: e.latlng.lng, address: `${e.latlng.lat.toFixed(5)}, ${e.latlng.lng.toFixed(5)}` }); } }); return null; }

export default function RouteMap({ pickup, destination, routeLine, onPick, onMovePickup, onMoveDestination, picking = false, captainLocation, className = 'h-full w-full' }) {
  const pickupPoint = pointForMap(pickup);
  const destinationPoint = pointForMap(destination);
  const captainPoint = pointForMap(captainLocation);
  const center = pickupPoint || config.serviceCenter;
  const line = routeLine?.length
    ? routeLine.map((point) => pointForMap({ lat: point?.[0], lng: point?.[1] })).filter(Boolean)
    : (pickupPoint && destinationPoint ? [pickupPoint, destinationPoint] : []);
  return <MapContainer center={center} zoom={13} className={className} scrollWheelZoom>
    <TileLayer url={config.tileUrl} attribution='&copy; OpenStreetMap contributors' maxZoom={19} />
    <Viewport pickup={pickup} destination={destination} /><ClickPicker enabled={picking} onPick={onPick} />
    {pickupPoint && <Marker position={pickupPoint} icon={pinIcon('#FFD400')} draggable={!!onMovePickup} eventHandlers={onMovePickup ? { dragend(e) { const p=e.target.getLatLng(); onMovePickup({lat:p.lat,lng:p.lng,address:`${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`}); } } : undefined}><Popup>Pickup · {pickup.address}</Popup></Marker>}
    {destinationPoint && <Marker position={destinationPoint} icon={pinIcon('#2563EB')} draggable={!!onMoveDestination} eventHandlers={onMoveDestination ? { dragend(e) { const p=e.target.getLatLng(); onMoveDestination({lat:p.lat,lng:p.lng,address:`${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`}); } } : undefined}><Popup>Destination · {destination.address}</Popup></Marker>}
    {captainPoint && <Marker position={captainPoint} icon={L.divIcon({ className: 'rl-pin', html: '<div style="background:#111;color:#ffd400;border:3px solid white;border-radius:50%;width:30px;height:30px;display:grid;place-items:center;font-size:16px">●</div>', iconSize: [30,30], iconAnchor: [15,15] })}><Popup>Your captain</Popup></Marker>}
    {line.length > 1 && <Polyline positions={line} pathOptions={{ color: '#2563eb', weight: 5, opacity: 0.8 }} />}
  </MapContainer>;
}
