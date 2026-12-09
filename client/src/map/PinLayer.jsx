import { Marker, Circle } from 'react-leaflet';
import L from 'leaflet';

const pin = (color = '#111') =>
  L.divIcon({
    html: `<div style="width:18px;height:18px;border-radius:9999px;background:${color};border:3px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.45)"></div>`,
    className: '',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });

/** Draggable pickup / drop pins + optional search radius pulse. */
export default function PinLayer({ pickup, drop, draggable = true, onDragEnd, radiusM = 0, radiusCenter }) {
  return (
    <>
      {pickup ? (
        <Marker
          position={[pickup.lat, pickup.lng]}
          icon={pin('#16A34A')}
          draggable={draggable}
          eventHandlers={onDragEnd ? { dragend: (e) => onDragEnd('pickup', e.target.getLatLng()) } : undefined}
        />
      ) : null}
      {drop ? (
        <Marker
          position={[drop.lat, drop.lng]}
          icon={pin('#DC2626')}
          draggable={draggable}
          eventHandlers={onDragEnd ? { dragend: (e) => onDragEnd('drop', e.target.getLatLng()) } : undefined}
        />
      ) : null}
      {radiusCenter && radiusM ? (
        <Circle center={[radiusCenter.lat, radiusCenter.lng]} radius={radiusM} pathOptions={{ color: '#FFD400', fillOpacity: 0.08 }} />
      ) : null}
    </>
  );
}
