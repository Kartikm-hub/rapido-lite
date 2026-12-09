export default function EmptyState({ icon: Icon, title, children }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-black/15 p-8 text-center">
      {Icon && <Icon className="h-8 w-8 text-ink-faint" aria-hidden="true" />}
      <h3 className="text-base font-bold">{title}</h3>
      {children && <p className="max-w-sm text-sm text-ink-muted">{children}</p>}
    </div>
  );
}
