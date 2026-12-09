import { Link } from 'react-router-dom';
import Button from '../components/ui/Button';

export default function NotFound() {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-4xl font-extrabold">Page not found</h1>
      <p className="text-ink-muted">That address doesn’t exist in Rapido-lite.</p>
      <Button as={Link} to="/">Go to home</Button>
    </div>
  );
}
