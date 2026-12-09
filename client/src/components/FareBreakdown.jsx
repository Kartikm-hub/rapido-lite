import { formatRupees } from '../lib/money.js';

export default function FareBreakdown({ fare, distanceM, durationS, paymentMethod }) {
  if (!fare) return null;
  const rows = [
    ['Base fare', fare.base],
    ['Distance', fare.distance],
    ['Time', fare.time],
  ];
  return (
    <div className="card space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Fare breakdown</p>
        {Number(fare.surge) > 1 ? (
          <span className="badge bg-amber-100 text-amber-800">Surge {Number(fare.surge).toFixed(2)}x</span>
        ) : null}
      </div>
      {rows.map(([label, paise]) => (
        <div key={label} className="flex justify-between text-xs text-neutral-600">
          <span>{label}</span>
          <span>{formatRupees(paise)}</span>
        </div>
      ))}
      {distanceM || durationS ? (
        <div className="flex justify-between text-xs text-neutral-500">
          <span>Trip</span>
          <span>
            {(Number(distanceM || 0) / 1000).toFixed(1)} km · {Math.round(Number(durationS || 0) / 60)} min
          </span>
        </div>
      ) : null}
      <div className="flex justify-between border-t border-neutral-200 pt-2 text-sm font-bold">
        <span>Total {paymentMethod ? `(${paymentMethod.toLowerCase()})` : ''}</span>
        <span>{formatRupees(fare.total)}</span>
      </div>
    </div>
  );
}
