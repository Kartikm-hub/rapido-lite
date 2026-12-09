import { useEffect, useRef, useState } from 'react';
import { MapPin, Search } from 'lucide-react';

let lastRequestAt = 0;

/** Photon geocoding: debounced ~600ms, cached, max one request per second. */
export default function SearchBox({ placeholder = 'Where to?', onSelect, className = '' }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const cache = useRef(new Map());
  const timer = useRef(null);

  useEffect(() => {
    if (query.trim().length < 3) {
      setResults([]);
      return undefined;
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const q = query.trim();
      if (cache.current.has(q)) return setResults(cache.current.get(q));
      const wait = Math.max(0, 1000 - (Date.now() - lastRequestAt));
      await new Promise((r) => setTimeout(r, wait));
      lastRequestAt = Date.now();
      setLoading(true);
      try {
        const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=5&lang=en`);
        const json = await res.json();
        const items = (json.features || []).map((f) => ({
          label: [f.properties.name, f.properties.street, f.properties.city].filter(Boolean).join(', '),
          lat: f.geometry.coordinates[1],
          lng: f.geometry.coordinates[0],
        }));
        cache.current.set(q, items);
        setResults(items);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 600);
    return () => clearTimeout(timer.current);
  }, [query]);

  return (
    <div className={`relative ${className}`}>
      <div className="flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-3 py-2.5">
        <Search size={16} className="text-neutral-500" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-transparent text-sm outline-none"
          aria-label={placeholder}
        />
        {loading ? <span className="text-[10px] text-neutral-400">searching…</span> : null}
      </div>
      {results.length ? (
        <ul className="absolute z-[600] mt-1 w-full overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-lg">
          {results.map((r, i) => (
            <li key={`${r.label}-${i}`}>
              <button
                type="button"
                className="flex w-full items-start gap-2 px-3 py-2 text-left text-xs hover:bg-neutral-50"
                onClick={() => {
                  onSelect?.(r);
                  setResults([]);
                  setQuery('');
                }}
              >
                <MapPin size={14} className="mt-0.5 shrink-0 text-danger" />
                <span>{r.label}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
