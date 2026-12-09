import { NavLink, Outlet, Link } from 'react-router-dom';

const APPS = [
  { to: '/rider', label: 'Rider' },
  { to: '/captain', label: 'Captain' },
  { to: '/admin', label: 'Admin' },
];

/** Shared chrome for every role. `nav` is a list of { to, label } that grows as pages are built. */
export default function AppShell({ title, nav = [], dense = false }) {
  const items = [...nav, ...APPS.filter((a) => !nav.some((n) => n.to === a.to))];
  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-[1000] border-b border-black/10 bg-brand pt-[env(safe-area-inset-top)]">
        <div className={`mx-auto flex items-center justify-between gap-3 px-4 py-3 ${dense ? 'max-w-7xl' : 'max-w-5xl'}`}>
          <Link to="/" className="font-display text-xl font-extrabold">Rapido-lite</Link>
          <span className="rounded-full bg-ink px-3 py-1 text-sm font-bold text-brand">{title}</span>
        </div>
        <nav aria-label="Apps" className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-3 pb-2">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end
              className={({ isActive }) => `whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-bold ${isActive ? 'bg-ink text-brand' : 'text-ink hover:bg-black/10'}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="px-4 py-3 text-center text-xs text-ink-muted">Academic project. No real rides, payments or drivers.</footer>
    </div>
  );
}
