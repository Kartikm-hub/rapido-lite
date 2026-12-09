import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function ErrorState({ error, onRetry, title = 'Something went wrong' }) {
  return (
    <div className="card flex flex-col items-center gap-2 py-8 text-center">
      <AlertTriangle className="text-danger" size={22} />
      <p className="text-sm font-semibold">{title}</p>
      <p className="max-w-xs text-xs text-neutral-500">{error?.message || 'Please try again.'}</p>
      {onRetry ? (
        <button type="button" className="btn-secondary mt-2" onClick={onRetry}>
          <RefreshCw size={16} /> Retry
        </button>
      ) : null}
    </div>
  );
}
