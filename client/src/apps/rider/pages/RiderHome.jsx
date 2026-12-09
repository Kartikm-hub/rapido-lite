import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { api } from '../../../services/api';
import { connectSocket } from '../../../services/socket';
import { useAuthStore } from '../../../store/useAuthStore';
import RoleGate from '../../../components/common/RoleGate';
import RouteMap from '../../../components/map/RouteMap';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const money = (paise) => inr.format((paise || 0) / 100);
const liveStatuses = ['REQUESTED', 'ACCEPTED', 'ARRIVED', 'STARTED'];

// Tiny TTL caches avoid repeat geocode/estimate calls for identical input.
const ttlCache = () => { const map = new Map(); return { get: (k) => { const h = map.get(k); if (h && h.expires > Date.now()) return h.value; map.delete(k); return null; }, set: (k, v, ttlMs) => { map.set(k, { value: v, expires: Date.now() + ttlMs }); if (map.size > 50) map.delete(map.keys().next().value); } }; };
const searchCache = ttlCache(); const estimateCache = ttlCache();
const pointKey = (p) => p ? `${p.lat.toFixed(4)},${p.lng.toFixed(4)}` : '';
const savedRide = () => { try { return JSON.parse(localStorage.getItem('rapido-active-ride') || 'null'); } catch { return null; } };

function RiderDashboard() {
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user); const setUser = useAuthStore((s) => s.setUser);
  const [pickup, setPickup] = useState(null); const [destination, setDestination] = useState(null);
  const [destinationText, setDestinationText] = useState(''); const [results, setResults] = useState([]);
  const [estimate, setEstimate] = useState(null); const [activeRide, setActiveRide] = useState(savedRide());
  const [captainLocation, setCaptainLocation] = useState(null); const [pickField, setPickField] = useState(null);
  const [busy, setBusy] = useState(false); const [searching, setSearching] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('CASH'); const [walletBalance, setWalletBalance] = useState(user.walletBalancePaise || 0);

  const syncRide = useCallback((patch) => setActiveRide((old) => {
    if (!old || String(old.id) !== String(patch.rideId || patch.id)) return old;
    const next = { ...old, ...patch, id: old.id, otp: patch.otp || old.otp };
    localStorage.setItem('rapido-active-ride', JSON.stringify(next));
    return next;
  }), []);

  useEffect(() => {
    const socket = connectSocket(token);
    const onUpdate = (event) => { syncRide(event); if (event.status === 'NO_CAPTAIN') { toast.error('No nearby captain is available. Please try again.'); api.get('/wallet').then(({balancePaise})=>{setWalletBalance(balancePaise);const fresh=useAuthStore.getState().user;if(fresh)setUser({...fresh,walletBalancePaise:balancePaise});}).catch(()=>{}); } };
    const onLocation = (event) => setCaptainLocation(event.location);
    socket.on('ride:update', onUpdate); socket.on('ride:location', onLocation);
    api.get('/wallet').then(({ balancePaise }) => setWalletBalance(balancePaise)).catch(() => {});
    api.get('/rides').then(({ rides }) => {
      const stored = savedRide();
      const live = rides.find((r) => liveStatuses.includes(r.status));
      if (stored?.id) api.get(`/rides/${stored.id}`).then(({ ride }) => setActiveRide({ ...ride, otp: stored.otp }));
      else if (live) setActiveRide((old) => { const next = { ...live, otp: old?.id === live.id ? old.otp : undefined }; localStorage.setItem('rapido-active-ride', JSON.stringify(next)); return next; });
    }).catch(() => {});
    return () => { socket.off('ride:update', onUpdate); socket.off('ride:location', onLocation); };
  }, [token, syncRide, setUser]);

  useEffect(() => {
    const rideId = activeRide?.id;
    const shouldPoll = rideId && (liveStatuses.includes(activeRide.status) || (activeRide.status === 'COMPLETED' && activeRide.paymentStatus !== 'PAID'));
    if (!shouldPoll) return undefined;
    let active = true; let polling = false;
    const pollRide = async () => {
      if (polling) return; polling = true;
      try {
        const { ride } = await api.get(`/rides/${rideId}`);
        if (active) setActiveRide((old) => {
          if (!old || old.id !== rideId) return old;
          const next = { ...old, ...ride, otp: old.otp };
          localStorage.setItem('rapido-active-ride', JSON.stringify(next));
          return next;
        });
      } catch { /* Socket.IO remains the primary update channel. */ }
      finally { polling = false; }
    };
    const timer = setInterval(pollRide, 4000);
    return () => { active = false; clearInterval(timer); };
  }, [activeRide?.id, activeRide?.status, activeRide?.paymentStatus]);

  async function useMyLocation(field) {
    if (!navigator.geolocation) return toast.error('This browser does not support location. You can choose a point on the map.');
    navigator.geolocation.getCurrentPosition((pos) => {
      const point = { lat: pos.coords.latitude, lng: pos.coords.longitude, address: 'My current location' };
      if (field === 'pickup') setPickup(point); else setDestination(point);
      setEstimate(null);
    }, () => toast.error('Location access was unavailable. Choose your location on the map instead.'), { enableHighAccuracy: true, timeout: 12000 });
  }
  async function searchDestination(e) {
    e.preventDefault();
    const query = destinationText.trim().toLowerCase();
    const key = `s:${query}`;
    const hit = searchCache.get(key);
    if (hit) { setResults(hit); return; }
    setSearching(true); setResults([]);
    try { const response = await api.get('/map/search', { params: { q: destinationText } }); searchCache.set(key, response.results, 10 * 60 * 1000); setResults(response.results); if (!response.results.length) toast.error('No matching places found.'); }
    catch (error) { toast.error(error.message); } finally { setSearching(false); }
  }
  async function getEstimate() {
    if (!pickup || !destination) return toast.error('Set both pickup and destination first.');
    const key = `e:${pointKey(pickup)}>${pointKey(destination)}`;
    const hit = estimateCache.get(key);
    if (hit) { setEstimate(hit); return; }
    setBusy(true);
    try { const result = await api.post('/map/estimate', { pickup, destination }); estimateCache.set(key, result, 60 * 1000); setEstimate(result); }
    catch (error) { toast.error(error.message); } finally { setBusy(false); }
  }
  async function bookRide() {
    setBusy(true);
    try {
      const ride = await api.post('/rides', { pickup, destination, paymentMethod });
      const saved = { ...ride, id: ride.id, otp: ride.otp };
      setActiveRide(saved); localStorage.setItem('rapido-active-ride', JSON.stringify(saved)); if(paymentMethod==='WALLET'){setWalletBalance((old)=>old-ride.farePaise);setUser({...user,walletBalancePaise:walletBalance-ride.farePaise});} toast.success('Ride request sent to nearby captains.');
    } catch (error) { toast.error(error.message); } finally { setBusy(false); }
  }
  async function cancelRide() {
    try { const { ride } = await api.post(`/rides/${activeRide.id}/cancel`); setActiveRide(ride); localStorage.removeItem('rapido-active-ride'); if(ride.paymentMethod==='WALLET'){const wallet=await api.get('/wallet');setWalletBalance(wallet.balancePaise);setUser({...user,walletBalancePaise:wallet.balancePaise});} toast('Ride cancelled'); }
    catch (error) { toast.error(error.message); }
  }
  async function confirmCash() {
    try { const { ride } = await api.post(`/rides/${activeRide.id}/payment/confirm`); setActiveRide(ride); localStorage.removeItem('rapido-active-ride'); toast.success('Cash payment recorded for this demo.'); }
    catch (error) { toast.error(error.message); }
  }
  function chooseMapPoint(point) {
    if (pickField === 'pickup') setPickup(point); else if (pickField === 'destination') { setDestination(point); setDestinationText(point.address); }
    setEstimate(null); setPickField(null);
  }
  const done = activeRide && (['CANCELLED', 'NO_CAPTAIN'].includes(activeRide.status) || (activeRide.status === 'COMPLETED' && activeRide.paymentStatus === 'PAID'));

  return <div className="mx-auto max-w-7xl p-3 md:p-5">
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(340px,.7fr)]">
      <div className="relative h-[42vh] min-h-[320px] overflow-hidden rounded-2xl ring-1 ring-black/10 lg:h-[calc(100dvh-12rem)]"><RouteMap pickup={activeRide?.pickup || pickup} destination={activeRide?.destination || destination} routeLine={activeRide?.routeLine || estimate?.routeLine} onPick={chooseMapPoint} onMovePickup={activeRide ? undefined : (point)=>{setPickup(point);setEstimate(null);}} onMoveDestination={activeRide ? undefined : (point)=>{setDestination(point);setEstimate(null);}} picking={!!pickField} captainLocation={captainLocation} />
        {pickField && <div className="absolute left-3 top-3 z-[500] rounded-xl bg-white px-4 py-3 text-sm font-bold shadow">Tap the map to set {pickField}</div>}
      </div>
      <div className="space-y-4">
        {activeRide && !done ? <Card title="Your ride" className="border-l-4 border-brand">
          <p className="text-2xl font-extrabold">{activeRide.status.replaceAll('_', ' ')}</p>
          <p className="mt-1 text-sm text-ink-muted">{activeRide.pickup?.address} → {activeRide.destination?.address}</p>
          <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-surface-sunken p-3 text-sm"><span>Trip estimate</span><b>{activeRide.distanceKm?.toFixed(1)} km · {money(activeRide.farePaise)}</b><span>Payment</span><b>{activeRide.paymentMethod} · {activeRide.paymentStatus || 'PENDING'}</b></div>
          {activeRide.otp && ['REQUESTED', 'ACCEPTED', 'ARRIVED'].includes(activeRide.status) && <div className="mt-4 rounded-xl bg-brand-soft p-4"><div className="text-xs font-bold uppercase tracking-wide">Share this OTP only with your captain</div><div className="mt-1 text-3xl font-extrabold tracking-[.25em]">{activeRide.otp}</div></div>}
          {activeRide.captain && <div className="mt-4 rounded-xl border p-3"><b>{activeRide.captain.name}</b><p className="text-sm">{activeRide.captain.bike?.make} {activeRide.captain.bike?.model} · {activeRide.captain.bike?.plate}</p><a className="font-bold underline" href={`tel:${activeRide.captain.phone}`}>{activeRide.captain.phone}</a></div>}
          {activeRide.paymentStatus === 'REQUESTED' && <Button className="mt-4 w-full" onClick={confirmCash}>Confirm cash paid · {money(activeRide.farePaise)}</Button>}
          {activeRide.paymentMethod === 'WALLET' && activeRide.status === 'COMPLETED' && <p className="mt-3 rounded-xl bg-green-50 p-3 text-sm font-bold text-green-900">Paid from demo wallet. No real payment was taken.</p>}
          {['REQUESTED', 'ACCEPTED'].includes(activeRide.status) && <Button variant="ghost" className="mt-2 w-full" onClick={cancelRide}>Cancel ride</Button>}
          {activeRide.status === 'STARTED' && <p className="mt-3 rounded-xl bg-blue-50 p-3 text-sm font-bold text-blue-900">Your ride is in progress. The captain’s location is shown on the map.</p>}
        </Card> : <Card title="Where to?">
          <div className="mb-3 grid grid-cols-2 gap-2"><Button variant="dark" onClick={() => useMyLocation('pickup')}>Use my location</Button><Button variant="ghost" onClick={() => setPickField('pickup')}>Pick on map</Button></div>
          <div className="flex items-center gap-3 rounded-xl border p-3"><span className="h-3 w-3 rounded-full bg-brand"/><div className="min-w-0 flex-1"><div className="text-xs font-bold uppercase text-ink-muted">Pickup</div><div className="truncate text-sm font-medium">{pickup?.address || 'Choose your pickup location'}</div></div></div>
          <form onSubmit={searchDestination} className="mt-3 flex gap-2"><input className="min-w-0 flex-1 rounded-xl border px-3 py-3" placeholder="Search destination" value={destinationText} onChange={(e) => setDestinationText(e.target.value)} minLength={3} required/><Button disabled={searching}>{searching ? '…' : 'Search'}</Button></form>
          {results.length > 0 && <div className="mt-2 max-h-44 space-y-1 overflow-auto">{results.map((point, i) => <button key={`${point.lat}-${i}`} className="block w-full rounded-lg p-2 text-left text-sm hover:bg-surface-sunken" onClick={() => { setDestination(point); setDestinationText(point.address); setResults([]); setEstimate(null); }}><b>{i + 1}.</b> {point.address}</button>)}</div>}
          <div className="mt-2 flex items-center gap-3 rounded-xl border p-3"><span className="h-3 w-3 rounded-full bg-route"/><div className="min-w-0 flex-1"><div className="text-xs font-bold uppercase text-ink-muted">Destination</div><div className="truncate text-sm font-medium">{destination?.address || 'Search or choose on map'}</div></div><Button variant="ghost" className="min-h-9 px-3" onClick={() => setPickField('destination')}>Map</Button></div>
          {estimate && <div className="mt-4 rounded-xl bg-surface-sunken p-4"><div className="flex justify-between"><span>{estimate.distanceKm.toFixed(1)} km · about {estimate.etaMinutes} min{estimate.source === 'ESTIMATE' ? ' · approx.' : ''}</span><b>{money(estimate.farePaise)}</b></div>{estimate.surgeMultiplier > 1 && <p className="mt-1 text-xs font-semibold text-amber-800">High demand · {estimate.surgeMultiplier.toFixed(1)}× fare applied</p>}</div>}
          <div className="mt-3 grid grid-cols-2 gap-2"><button className={`rounded-xl border p-3 text-left ${paymentMethod==='CASH'?'border-ink bg-brand-soft':''}`} onClick={()=>setPaymentMethod('CASH')}><b>Cash</b><div className="text-xs">Pay the captain</div></button><button className={`rounded-xl border p-3 text-left ${paymentMethod==='WALLET'?'border-ink bg-brand-soft':''}`} onClick={()=>setPaymentMethod('WALLET')}><b>Demo wallet</b><div className="text-xs">Balance {money(walletBalance)}</div></button></div>
          {estimate ? <Button disabled={busy} className="mt-3 w-full" onClick={bookRide}>{busy ? 'Requesting…' : 'Book bike taxi · ' + money(estimate.farePaise)}</Button> : <Button disabled={busy || !pickup || !destination} className="mt-3 w-full" onClick={getEstimate}>Get distance and fare</Button>}
        </Card>}
        {activeRide && done && <Card title="Previous request"><p className="font-bold">{activeRide.status.replaceAll('_', ' ')}</p><Button className="mt-3 w-full" onClick={() => { setActiveRide(null); setEstimate(null); localStorage.removeItem('rapido-active-ride'); }}>Book another ride</Button></Card>}
        {(!activeRide || done) && <Card title={`Demo wallet · ${money(walletBalance)}`}><p className="text-sm text-ink-muted">Top-ups use demo credit only; no real payment is taken.</p><Button variant="ghost" className="mt-3 w-full" onClick={async()=>{try{const {balancePaise}=await api.post('/wallet/topup',{amountPaise:50000});setWalletBalance(balancePaise);setUser({...user,walletBalancePaise:balancePaise});toast.success('₹500 demo credit added.');}catch(error){toast.error(error.message);}}}>Add ₹500 demo credit</Button></Card>}
        <p className="px-1 text-xs text-ink-muted">Your browser asks before sharing your location. Map search uses OpenStreetMap services. This is an academic demo.</p>
      </div>
    </div>
  </div>;
}

export default function RiderHome() { return <RoleGate role="RIDER" title="Rider sign in"><RiderDashboard /></RoleGate>; }
