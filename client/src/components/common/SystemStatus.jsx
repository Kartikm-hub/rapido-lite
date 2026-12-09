import { CheckCircle2, CircleAlert, Loader2 } from 'lucide-react';
import { useSystemStatus } from '../../hooks/useSystemStatus';
import Skeleton from '../ui/Skeleton';

const DB_LABEL = {
  connected: ['Connected', 'ok'],
  connecting: ['Connecting', 'wait'],
  disconnected: ['Disconnected', 'bad'],
  not_configured: ['Not configured (set MONGO_URI)', 'warn'],
  checking: ['Checking', 'wait'],
};
const UP_LABEL = { up: ['Online', 'ok'], down: ['Unreachable', 'bad'], checking: ['Checking', 'wait'] };

// Status is always icon + text + colour, never colour alone.
const tone = {
  ok: ['text-success', CheckCircle2],
  warn: ['text-amber-600', CircleAlert],
  bad: ['text-danger', CircleAlert],
  wait: ['text-ink-muted', Loader2],
};

function Row({ name, label, kind }) {
  const [color, Icon] = tone[kind];
  return (
    <li className="flex items-center justify-between py-2">
      <span className="text-ink-muted">{name}</span>
      <span className={`flex items-center gap-1.5 font-bold ${color}`}>
        <Icon className={`h-4 w-4 ${kind === 'wait' ? 'animate-spin' : ''}`} aria-hidden="true" />
        {label}
      </span>
    </li>
  );
}

export default function SystemStatus() {
  const { api, db, socket, checkedAt } = useSystemStatus();
  if (!checkedAt) {
    return (
      <div className="space-y-3" role="status" aria-label="Checking system status">
        <Skeleton className="h-5" /><Skeleton className="h-5" /><Skeleton className="h-5" />
      </div>
    );
  }
  return (
    <ul className="divide-y divide-black/5 text-sm" aria-live="polite">
      <Row name="API server" label={UP_LABEL[api][0]} kind={UP_LABEL[api][1]} />
      <Row name="MongoDB" label={DB_LABEL[db]?.[0] ?? db} kind={DB_LABEL[db]?.[1] ?? 'warn'} />
      <Row name="Realtime socket" label={UP_LABEL[socket][0]} kind={UP_LABEL[socket][1]} />
    </ul>
  );
}
