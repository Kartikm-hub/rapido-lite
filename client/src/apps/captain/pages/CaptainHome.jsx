import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { api } from '../../../services/api';
import { connectSocket } from '../../../services/socket';
import { useAuthStore } from '../../../store/useAuthStore';
import RoleGate from '../../../components/common/RoleGate';
import RouteMap from '../../../components/map/RouteMap';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';

const money = (paise) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format((paise || 0) / 100);
const activeStatuses = ['ACCEPTED', 'ARRIVED', 'STARTED'];
const kmBetween = (a, b) => { const r = Math.PI / 180; const dLat = (b.lat - a.lat) * r; const dLng = (b.lng - a.lng) * r; const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2; return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)); };

function Onboarding({ user }) {
  const [form, setForm] = useState(user.bike || { make: '', model: '', color: '', plate: '' });
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const setUser = useAuthStore((s) => s.setUser);
  async function submit(e) { e.preventDefault(); setBusy(true); setError(''); try { const { user: updated } = await api.patch('/captains/onboarding', form); setUser(updated); toast.success('Your application is with the admin.'); } catch (e2) { setError(e2.message); } finally { setBusy(false); } }
  const field = 'w-full rounded-xl border px-4 py-3';
  return <div className="mx-auto max-w-lg p-4 pt-8"><Card title={user.captainStatus === 'REJECTED' ? 'Update captain application' : 'Register your bike'}>
    <p className="mb-4 text-sm text-ink-muted">Add your bike details. The admin must approve your application before you can go online.</p>
    <form onSubmit={submit} className="space-y-3">{[['make','Bike make'],['model','Model'],['color','Color'],['plate','Number plate']].map(([name,label])=><input key={name} className={field} placeholder={label} value={form[name]||''} onChange={(e)=>setForm({...form,[name]:e.target.value})} required/>)}{error&&<p className="text-sm text-danger">{error}</p>}<Button className="w-full" disabled={busy}>{busy?'Submitting…':'Submit for approval'}</Button></form>
  </Card></div>;
}

function CaptainDashboard() {
  const token = useAuthStore((s) => s.token); const user = useAuthStore((s) => s.user); const setUser = useAuthStore((s) => s.setUser);
  const [offer, setOffer] = useState(null); const [ride, setRide] = useState(null); const [location, setLocation] = useState(user.location || null);
  const [earnings, setEarnings] = useState(user.walletBalancePaise || 0);
  const [serverError, setServerError] = useState(''); const [socketState, setSocketState] = useState('connecting');
  const [otp, setOtp] = useState(''); const [busy, setBusy] = useState(false); const latest = useRef(location);
  useEffect(() => { latest.current = location; }, [location]);
  const refresh = useCallback(async () => {
    try {
      const [{ user: fresh }, { rides }, wallet] = await Promise.all([api.get('/captains/me'), api.get('/captains/rides'), api.get('/wallet')]);
      setServerError('');
      setUser(fresh);
      setEarnings(wallet.balancePaise);
      const active = rides.find((item) => activeStatuses.includes(item.status) || (item.status === 'COMPLETED' && item.paymentStatus !== 'PAID'));
      setRide(active || null);
    } catch (error) { setServerError(error.message || 'Could not reach the API server.'); }
  }, [setUser]);
  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 15000);
    return () => clearInterval(timer);
  }, [refresh]);

  useEffect(() => {
    const socket = connectSocket(token);
    const onConnected = () => setSocketState('connected');
    const onDisconnected = () => setSocketState('disconnected');
    const onConnectError = () => setSocketState('unreachable');
    setSocketState(socket.connected ? 'connected' : 'connecting');
    const onOffer = (incoming) => { setOffer(incoming); toast('A new ride request is available.'); };
    const onExpired = ({ rideId }) => setOffer((old) => old?.rideId === rideId ? null : old);
    const onAssigned = (payload) => { setOffer(null); setRide({ id: payload.rideId, ...payload }); };
    const onUpdate = (payload) => { if (payload.rideId && payload.rideId === ride?.id) setRide((old) => ({ ...old, ...payload })); if(payload.paymentStatus==='PAID') refresh(); };
    socket.on('connect', onConnected); socket.on('disconnect', onDisconnected); socket.on('connect_error', onConnectError);
    socket.on('offer:new', onOffer); socket.on('offer:expired', onExpired); socket.on('ride:assigned', onAssigned); socket.on('ride:update', onUpdate);
    return () => { socket.off('connect', onConnected); socket.off('disconnect', onDisconnected); socket.off('connect_error', onConnectError); socket.off('offer:new', onOffer); socket.off('offer:expired', onExpired); socket.off('ride:assigned', onAssigned); socket.off('ride:update', onUpdate); };
  }, [token, ride?.id, refresh]);

  useEffect(() => {
    if (user.onlineStatus !== 'ONLINE') { setOffer(null); return undefined; }
    let active = true; let polling = false;
    const pollOffers = async () => {
      if (polling) return; polling = true;
      try { const { offers } = await api.get('/captains/offers'); if (active) setOffer(offers[0] || null); }
      catch { /* Socket.IO remains an additional offer channel. */ }
      finally { polling = false; }
    };
    pollOffers();
    const timer = setInterval(pollOffers, 2500);
    return () => { active = false; clearInterval(timer); };
  }, [user.onlineStatus]);

  useEffect(() => {
    if (!['ONLINE','ON_TRIP'].includes(user.onlineStatus) || !navigator.geolocation) return undefined;
    const socket = connectSocket(token);
    let lastPush = 0; let lastSent = null;
    // Prefer the socket channel; fall back to REST when the socket is down.
    // Throttle: at most one push per 4s unless the captain moved >15m, plus a keepalive every 10s.
    const pushLocation = (point, force = false) => {
      const now = Date.now();
      const movedKm = lastSent ? kmBetween(lastSent, point) : Infinity;
      if (!force && now - lastPush < 4000 && movedKm < 0.015) return;
      lastPush = now; lastSent = point;
      if (socket.connected) socket.emit('captain:location', { lat: point.lat, lng: point.lng });
      else api.patch('/captains/location', { lat: point.lat, lng: point.lng }).catch(() => {});
    };
    const watch = navigator.geolocation.watchPosition((pos) => {
      const point = { lat: pos.coords.latitude, lng: pos.coords.longitude, updatedAt: new Date() };
      latest.current = point; setLocation(point); pushLocation(point);
    }, () => {}, { enableHighAccuracy: true, maximumAge: 3000 });
    const timer = setInterval(() => { if (latest.current) pushLocation(latest.current, true); }, 10000);
    return () => { navigator.geolocation.clearWatch(watch); clearInterval(timer); };
  }, [user.onlineStatus, token]);

  async function goOnline(online) {
    let acquired = null;
    if (online) {
      if (!navigator.geolocation) return toast.error('This browser does not support location.');
      acquired = await new Promise((resolve) => navigator.geolocation.getCurrentPosition((pos)=>resolve({lat:pos.coords.latitude,lng:pos.coords.longitude,updatedAt:new Date()}),()=>resolve(null),{enableHighAccuracy:true,timeout:12000}));
      if (!acquired) return toast.error('Allow location access to go online.');
      setLocation(acquired); latest.current = acquired;
    }
    try {
      const { user: updated } = await api.patch('/captains/status', online ? { online, location: { lat: acquired.lat, lng: acquired.lng } } : { online });
      setUser(updated);
      toast.success(online ? 'You are online and can receive offers.' : 'You are offline.');
    } catch (error) { toast.error(error.message); }
  }
  async function answerOffer(accept) {
    if (!offer || busy) return;
    setBusy(true);
    try {
      if (accept) {
        const { ride: assigned } = await api.post(`/captains/offers/${offer.rideId}/accept`);
        setRide({ ...assigned, id: assigned.rideId }); setUser({ ...user, onlineStatus: 'ON_TRIP' });
      } else await api.post(`/captains/offers/${offer.rideId}/decline`);
      setOffer(null);
    } catch (error) { toast.error(error.message || 'This offer is no longer available.'); }
    finally { setBusy(false); }
  }
  async function action(path, body) {
    if (!ride) return; setBusy(true);
    try { const { ride: updated } = await api.post(`/rides/${ride.id}/${path}`, body); setRide(updated); setOtp(''); if (path === 'complete') setUser({ ...user, onlineStatus: 'OFFLINE', completedRides: (user.completedRides || 0) + 1 }); toast.success('Ride updated.'); }
    catch (error) { toast.error(error.message); } finally { setBusy(false); }
  }

  if (user.captainStatus !== 'APPROVED') return user.bike?.plate && user.captainStatus === 'PENDING' ? <div className="mx-auto max-w-xl p-6"><Card title="Application under review"><p>We have your {user.bike.make} {user.bike.model} ({user.bike.plate}) details. The admin needs to approve your captain account before you can go online.</p><Button variant="ghost" className="mt-4" onClick={refresh}>Check approval status</Button><Onboarding user={user}/></Card></div> : <Onboarding user={user}/>;

  return <div className="mx-auto max-w-7xl p-3 md:p-5"><div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(340px,.8fr)]">
    <div className="relative h-[38vh] min-h-[300px] overflow-hidden rounded-2xl ring-1 ring-black/10 lg:h-[calc(100dvh-12rem)]"><RouteMap pickup={ride?.pickup||offer?.pickup} destination={ride?.destination||offer?.destination} routeLine={ride?.routeLine||offer?.routeLine} captainLocation={location}/></div>
    <div className="space-y-4">
      {serverError && <Card title="Captain data could not load" className="border-l-4 border-danger"><p className="text-sm">{serverError}</p><p className="mt-2 text-sm text-ink-muted">Start the API in a terminal from the <b>server</b> folder with <code>npm run dev</code>. Check that MongoDB connects in that terminal.</p><Button variant="ghost" className="mt-3" onClick={refresh}>Try again</Button></Card>}
      <Card title="Realtime connection"><p className={`text-sm font-bold ${socketState==='connected'?'text-success':socketState==='unreachable'?'text-danger':'text-amber-700'}`}>{socketState==='connected'?'Socket.IO connected':socketState==='unreachable'?'Socket.IO unavailable · start the API server':'Connecting to Socket.IO…'}</p><p className="mt-1 text-xs text-ink-muted">Ride offers and live location need the API server running on port 5000.</p></Card>
      <Card title="Captain dashboard"><div className="flex items-center justify-between"><div><div className="text-2xl font-extrabold">{user.onlineStatus.replace('_',' ')}</div><p className="text-sm text-ink-muted">{user.completedRides || 0} completed rides · {money(earnings)} demo earnings balance</p></div><Button variant={user.onlineStatus==='ONLINE'?'dark':'primary'} disabled={user.onlineStatus==='ON_TRIP'} onClick={()=>goOnline(user.onlineStatus!=='ONLINE')}>{user.onlineStatus==='ONLINE'?'Go offline':'Go online'}</Button></div></Card>
      {offer && <Card title="New ride request" className="border-2 border-brand"><p className="text-sm">Pickup {offer.distanceToPickupKm} km away</p><p className="mt-1 font-bold">{offer.pickup?.address}</p><p className="mt-1 text-sm">To: {offer.destination?.address}</p><div className="mt-3 flex justify-between rounded-xl bg-surface-sunken p-3"><span>{offer.distanceKm?.toFixed(1)} km · {offer.etaMinutes} min</span><b>{money(offer.farePaise)}</b></div><div className="mt-3 flex gap-2"><Button variant="dark" className="flex-1" disabled={busy} onClick={()=>answerOffer(true)}>Accept ride</Button><Button variant="ghost" className="flex-1" disabled={busy} onClick={()=>answerOffer(false)}>Decline</Button></div></Card>}
      {ride && <Card title="Current ride"><p className="text-xl font-extrabold">{ride.status.replaceAll('_',' ')}</p><p className="mt-2 text-sm">{ride.pickup?.address} → {ride.destination?.address}</p><p className="mt-2 font-bold">{money(ride.farePaise)} · {ride.distanceKm?.toFixed(1)} km</p>
        {ride.status==='ACCEPTED'&&<Button className="mt-4 w-full" disabled={busy||!location} onClick={()=>action('arrived')}>I have arrived at pickup</Button>}
        {ride.status==='ARRIVED'&&<form className="mt-4 space-y-2" onSubmit={(e)=>{e.preventDefault();action('start',{otp});}}><label className="text-sm font-bold" htmlFor="ride-otp">Ask rider for their 4 digit OTP</label><input id="ride-otp" className="w-full rounded-xl border px-4 py-3 text-center text-2xl tracking-[.3em]" inputMode="numeric" maxLength={4} value={otp} onChange={(e)=>setOtp(e.target.value.replace(/\D/g,'').slice(0,4))} required/><Button className="w-full" disabled={busy||otp.length!==4}>Verify OTP and start ride</Button></form>}
        {ride.status==='STARTED'&&<Button className="mt-4 w-full" disabled={busy} onClick={()=>action('complete')}>Complete trip at destination</Button>}
        {ride.status==='COMPLETED'&&ride.paymentStatus!=='PAID'&&<><p className="mt-3 rounded-xl bg-brand-soft p-3 text-sm">Collect {money(ride.farePaise)} in cash from the rider.</p>{ride.paymentStatus!=='REQUESTED'&&<Button className="mt-3 w-full" disabled={busy} onClick={()=>action('payment/request')}>Request cash payment</Button>}<p className="mt-2 text-center text-sm">{ride.paymentStatus==='REQUESTED'?'Waiting for rider to confirm cash payment…':'Ride completed. Request the fare when you receive cash.'}</p></>}
      </Card>}
      {!ride&&!offer&&<Card title="Ready for requests"><p className="text-sm text-ink-muted">When online, keep this page open. Nearby requests arrive here and your location updates while available.</p><p className="mt-3 text-sm">Completed rides: <b>{user.completedRides||0}</b></p></Card>}
    </div>
  </div><p className="mt-3 text-xs text-ink-muted">Location is shared only while you are online or on a trip. This app records demo cash payments only.</p></div>;
}

export default function CaptainHome() { return <RoleGate role="CAPTAIN" title="Captain sign in"><CaptainDashboard /></RoleGate>; }
