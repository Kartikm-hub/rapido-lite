import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Bike, ShieldAlert } from 'lucide-react';
import BaseMap from '../map/BaseMap.jsx';
import GlidingMarker from '../map/GlidingMarker.jsx';
import api from '../lib/api.js';
import Footer from '../components/Footer.jsx';

/** Public share page: polls GET /track/:token every 3 s. No sockets, no auth. */
export default function Track() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await api.get(`/track/${token}`);
        if (!cancelled) {
          setData(res);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) setError(err);
      }
    };
    load();
    const t = setInterval(load, 3000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [token]);

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <header className="flex items-center gap-2 border-b border-neutral-200 bg-white px-4 py-3">
        <Bike size={18} />
        <div>
          <h1 className="text-sm font-bold">Shared trip</h1>
          <p className="text-[11px] text-neutral-500">Live captain position · read-only</p>
        </div>
      </header>
      <div className="map-shell flex-1">
        <BaseMap center={data?.position || { lat: 27.4924, lng: 77.6737 }} zoom={15}>
          {data?.position ? <GlidingMarker position={data.position} /> : null}
        </BaseMap>
      </div>
      <div className="bg-white p-4">
        {error ? (
          <p className="flex items-center gap-2 text-sm text-danger"><ShieldAlert size={16} /> Link expired or ride ended.</p>
        ) : (
          <div className="text-sm">
            <p className="font-semibold">{data?.captainName || 'Loading…'}</p>
            <p className="text-xs text-neutral-500">{data?.vehicleNumber || ''} · {data?.status || ''}</p>
            {data?.stopped ? <p className="mt-2 text-xs font-semibold text-neutral-500">This trip has ended. Live sharing stopped.</p> : null}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}
