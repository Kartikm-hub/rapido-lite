export default function Card({ title, action, children, className = '' }) {
  return (
    <section className={`rounded-2xl bg-surface p-5 ring-1 ring-black/5 ${className}`}>
      {(title || action) && (
        <header className="mb-3 flex items-center justify-between gap-3">
          {title && <h2 className="text-lg font-bold">{title}</h2>}
          {action}
        </header>
      )}
      {children}
    </section>
  );
}
