import { useCallback, useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import toast from 'react-hot-toast';
import { api } from '../../../services/api';
import { connectSocket } from '../../../services/socket';
import { useAuthStore } from '../../../store/useAuthStore';
import { config } from '../../../utils/config';
import { pinIcon } from '../../../components/map/BaseMap';
import RoleGate from '../../../components/common/RoleGate';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';

const money = (paise) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format((paise || 0) / 100);
const labels = [['riders','Riders'],['captains','Approved captains'],['pendingCaptains','Awaiting approval'],['onlineCaptains','Online now'],['rides','All rides'],['completedRides','Completed rides']];

function AdminDashboardContent() {
  const token = useAuthStore((s) => s.token);
  const [stats, setStats] = useState(null); const [captains, setCaptains] = useState([]); const [rides, setRides] = useState([]); const [live, setLive] = useState([]); const [settings, setSettings] = useState(null); const [busy, setBusy] = useState('');
  const refresh = useCallback(async () => {
    try {
      const [s,c,r,l,p] = await Promise.all([api.get('/admin/stats'),api.get('/admin/captains'),api.get('/admin/rides'),api.get('/admin/live'),api.get('/admin/settings')]);
      setStats(s); setCaptains(c.captains); setRides(r.rides); setLive(l.captains); setSettings(p.settings);
    } catch (error) { toast.error(error.message); }
  }, []);
  useEffect(() => { refresh(); const socket = connectSocket(token); const onLive = (incoming) => setLive((old) => [incoming, ...old.filter((item) => item.id !== incoming.captainId)]); socket.on('admin:location', onLive); const interval = setInterval(refresh, 15000); return () => { clearInterval(interval); socket.off('admin:location', onLive); }; }, [refresh, token]);

  async function decide(captain, decision) {
    setBusy(captain.id);
    try { await api.patch(`/admin/captains/${captain.id}`, { decision }); toast.success(`Captain ${decision.toLowerCase()}.`); await refresh(); }
    catch (error) { toast.error(error.message); } finally { setBusy(''); }
  }
  async function saveSettings(e) {
    e.preventDefault(); setBusy('settings');
    try { const { settings: saved } = await api.patch('/admin/settings', { baseFarePaise: Math.round(Number(settings.baseFareRupees)*100), perKmPaise: Math.round(Number(settings.perKmRupees)*100), perMinutePaise: Math.round(Number(settings.perMinuteRupees)*100), minimumFarePaise: Math.round(Number(settings.minimumFareRupees)*100), captainSharePercent: Number(settings.captainSharePercent), surgeCap: Number(settings.surgeCap) }); setSettings(saved); toast.success('Fare settings saved.'); }
    catch (error) { toast.error(error.message); } finally { setBusy(''); }
  }
  const pending = captains.filter((c) => c.captainStatus === 'PENDING');
  const formSettings = settings && (settings.baseFareRupees === undefined ? { ...settings, baseFareRupees: settings.baseFarePaise/100, perKmRupees: settings.perKmPaise/100, perMinuteRupees: settings.perMinutePaise/100, minimumFareRupees: settings.minimumFarePaise/100, surgeCap: settings.surgeCap ?? 1.5 } : settings);

  return <div className="mx-auto max-w-7xl space-y-4 p-4">
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">{labels.map(([key,label])=><Card key={key} className="p-4"><div className="text-xs font-bold text-ink-muted">{label}</div><div className="mt-1 text-2xl font-extrabold">{stats?.[key] ?? '—'}</div></Card>)}</div>
    <div className="grid gap-4 lg:grid-cols-[.8fr_1.2fr]">
      <Card title={`Captain applications · ${pending.length}`}>
        {pending.length===0?<p className="text-sm text-ink-muted">No captain applications are waiting.</p>:<div className="space-y-3">{pending.map((captain)=><div key={captain.id} className="rounded-xl border p-3"><div className="font-bold">{captain.name}</div><div className="text-sm text-ink-muted">{captain.email} · {captain.phone}</div><div className="mt-2 text-sm">{captain.bike?.make} {captain.bike?.model} · {captain.bike?.color} · <b>{captain.bike?.plate}</b></div><div className="mt-3 flex gap-2"><Button className="flex-1" disabled={busy===captain.id} onClick={()=>decide(captain,'APPROVED')}>Approve</Button><Button variant="ghost" className="flex-1" disabled={busy===captain.id} onClick={()=>decide(captain,'REJECTED')}>Decline</Button></div></div>)}</div>}
      </Card>
      <Card title={`Live map · ${live.length} captain${live.length===1?'':'s'}`}>
        <div className="h-[340px] overflow-hidden rounded-xl"><MapContainer center={config.serviceCenter} zoom={12} className="h-full w-full"><TileLayer url={config.tileUrl} attribution='&copy; OpenStreetMap contributors'/>{live.filter((c)=>c.location?.lat&&c.location?.lng).map((c)=><Marker key={c.id||c.captainId} position={[c.location.lat,c.location.lng]} icon={pinIcon(c.status==='ON_TRIP'?'#2563eb':'#16a34a')}><Popup>{c.name} · {c.status}</Popup></Marker>)}</MapContainer></div>
      </Card>
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Fare settings"><p className="mb-3 text-sm text-ink-muted">Amounts are in rupees. Surge is calculated from active pickup demand and nearby online captains, capped by this setting.</p>{formSettings&&<form className="grid grid-cols-2 gap-3" onSubmit={saveSettings}>{[['baseFareRupees','Base fare'],['perKmRupees','Per km'],['perMinuteRupees','Per minute'],['minimumFareRupees','Minimum fare'],['captainSharePercent','Captain share %'],['surgeCap','Surge cap (×)']].map(([key,label])=><label key={key} className="text-xs font-bold">{label}<input className="mt-1 w-full rounded-xl border px-3 py-2 text-base font-normal" type="number" min={key==='surgeCap'?'1':'0'} max={key==='surgeCap'?'3':undefined} step="0.25" value={formSettings[key]} onChange={(e)=>setSettings({...formSettings,[key]:e.target.value})}/></label>)}<Button className="col-span-2" disabled={busy==='settings'}>Save pricing</Button></form>}</Card>
      <Card title="Recent rides"><div className="max-h-[340px] space-y-2 overflow-auto">{rides.length===0?<p className="text-sm text-ink-muted">No rides yet.</p>:rides.slice(0,20).map((ride)=><div key={ride.id} className="flex items-start justify-between gap-3 rounded-xl bg-surface-sunken p-3 text-sm"><div><b>{ride.status.replaceAll('_',' ')}</b><div className="text-xs text-ink-muted">{ride.rider?.name||'Rider'}{ride.captain?` · ${ride.captain.name}`:''}</div><div className="mt-1 max-w-[36ch] truncate">{ride.pickup?.address} → {ride.destination?.address}</div></div><div className="text-right"><b>{money(ride.farePaise)}</b><div className="text-xs text-ink-muted">{ride.paymentStatus}</div></div></div>)}</div></Card>
    </div>
    <p className="text-xs text-ink-muted">Live data refreshes automatically. Approvals are recorded in this academic demo.</p>
  </div>;
}

export default function AdminDashboard() { return <RoleGate role="ADMIN" title="Admin sign in"><AdminDashboardContent /></RoleGate>; }
