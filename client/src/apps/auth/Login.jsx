import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Bike, Loader2 } from 'lucide-react';
import useAuth from '../../store/auth.js';
import Footer from '../../components/Footer.jsx';

const DEMO = [
  ['rider1@demo.com', 'Rider@123', 'Rider'],
  ['captain1@demo.com', 'Captain@123', 'Captain'],
  ['admin@demo.com', 'Admin@123', 'Admin'],
];

export default function Login() {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');

  const submit = async (e) => {
    e?.preventDefault();
    setError('');
    if (!form.email || !form.password) return setError('Email and password are required');
    try {
      const data = await login(form.email, form.password);
      toast.success(`Welcome back, ${data.user.name}`);
      const role = data.user.role;
      navigate(role === 'RIDER' ? '/rider' : role === 'CAPTAIN' ? '/captain' : '/admin', { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed');
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-neutral-100">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-5 px-4 py-10">
        <div className="text-center">
          <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand shadow">
            <Bike size={28} />
          </span>
          <h1 className="mt-3 text-2xl font-black">Rapido-lite</h1>
          <p className="text-xs text-neutral-500">Academic ride booking · rider, captain &amp; admin</p>
        </div>

        <form onSubmit={submit} className="card space-y-3">
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" className="input" type="email" autoComplete="email" value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@demo.com" />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input id="password" className="input" type="password" autoComplete="current-password" value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••" />
          </div>
          {error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-danger">{error}</p> : null}
          <button className="btn-primary w-full" type="submit" disabled={loading}>
            {loading ? <Loader2 size={16} className="animate-spin" /> : null} Log in
          </button>
          <p className="text-center text-xs text-neutral-500">
            New here? <Link className="font-semibold text-ink underline" to="/register">Create an account</Link>
          </p>
        </form>

        <div className="card">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">Demo accounts (tap to fill)</p>
          <div className="grid gap-2">
            {DEMO.map(([email, password, label]) => (
              <button key={email} type="button" className="btn-secondary justify-between text-xs"
                onClick={() => setForm({ email, password })}>
                <span>{label}</span><span className="font-mono text-[10px] text-neutral-500">{email}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
