export default function Skeleton({ className = 'h-4 w-full' }) {
  return <div className={`animate-pulse rounded-md bg-black/10 ${className}`} aria-hidden="true" />;
}
