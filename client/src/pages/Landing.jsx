import { Link } from 'react-router-dom';
import { Bike, ShieldCheck, UserRound } from 'lucide-react';
import Card from '../components/ui/Card';
import SystemStatus from '../components/common/SystemStatus';

const roles = [
  { to: '/rider', icon: UserRound, title: 'Ride with Rapido-lite', text: 'Book a bike, see your captain arrive, pay and rate.' },
  { to: '/captain', icon: Bike, title: 'Drive as a captain', text: 'Go online, accept offers and track your earnings.' },
  { to: '/admin', icon: ShieldCheck, title: 'Run the platform', text: 'Approve captains, watch the live map, set pricing.' },
];

export default function Landing() {
  return (
    <div className="min-h-full bg-brand">
      <div className="mx-auto max-w-5xl px-4 pb-10 pt-[max(2rem,env(safe-area-inset-top))]">
        <h1 className="font-display text-5xl font-extrabold leading-none sm:text-7xl">Rapido-lite</h1>
        <p className="mt-3 max-w-md text-lg font-medium">Bike taxis matched to the nearest captain in seconds.</p>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {roles.map(({ to, icon: Icon, title, text }) => (
            <Link key={to} to={to} className="rounded-2xl bg-ink p-5 text-white transition-transform hover:-translate-y-0.5">
              <Icon className="h-7 w-7 text-brand" aria-hidden="true" />
              <h2 className="mt-4 text-xl font-bold">{title}</h2>
              <p className="mt-1 text-sm text-zinc-300">{text}</p>
            </Link>
          ))}
        </div>

        <Card title="System status" className="mt-6 max-w-md"><SystemStatus /></Card>
        <p className="mt-6 text-xs">Academic project. No real rides, payments or drivers.</p>
      </div>
    </div>
  );
}
