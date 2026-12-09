import { useState } from 'react';
import { api } from '../../services/api';
import { useAuthStore } from '../../store/useAuthStore';
import Button from '../ui/Button';
import Card from '../ui/Card';

export default function AuthPanel({ role, title }) {
  const setSession = useAuthStore((s) => s.setSession);
  const [mode, setMode] = useState(role === 'ADMIN' ? 'login' : 'register');
  const [form, setForm] = useState({ name: '', phone: '', email: '', password: '' });
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const session = mode === 'register' ? await api.post('/auth/register', { ...form, role }) : await api.post('/auth/login', { email: form.email, password: form.password });
      if (session.user.role !== role) throw new Error(`This account belongs to the ${session.user.role.toLowerCase()} dashboard.`);
      setSession(session);
    } catch (err) { setError(err.message || 'Could not sign in. Please try again.'); }
    finally { setBusy(false); }
  }
  const field = 'w-full rounded-xl border border-black/10 bg-white px-4 py-3 outline-none focus:border-ink';
  return <div className="mx-auto max-w-md p-4 pt-8"><Card title={title}>
    <p className="mb-4 text-sm text-ink-muted">{mode === 'register' ? 'Create your account to continue.' : 'Sign in to open your dashboard.'}</p>
    <form onSubmit={submit} className="space-y-3">
      {mode === 'register' && <><input className={field} name="name" placeholder="Full name" value={form.name} onChange={change} required minLength={2} /><input className={field} name="phone" placeholder="Phone number" value={form.phone} onChange={change} required minLength={7} /></>}
      <input className={field} name="email" type="email" placeholder="Email" value={form.email} onChange={change} required />
      <input className={field} name="password" type="password" placeholder="Password (8+ characters)" value={form.password} onChange={change} required minLength={mode === 'register' ? 8 : 1} />
      {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
      <Button className="w-full" disabled={busy}>{busy ? 'Please wait…' : mode === 'register' ? 'Create account' : 'Sign in'}</Button>
    </form>
    {role !== 'ADMIN' && <button className="mt-4 text-sm font-bold underline" onClick={() => setMode(mode === 'register' ? 'login' : 'register')}>{mode === 'register' ? 'Already registered? Sign in' : 'New here? Create an account'}</button>}
    {role === 'ADMIN' && <p className="mt-4 text-xs text-ink-muted">Admin access is created with the server seed command.</p>}
  </Card></div>;
}
