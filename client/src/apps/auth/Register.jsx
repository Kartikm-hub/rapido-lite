import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Loader2 } from 'lucide-react';
import useAuth from '../../store/auth.js';
import Footer from '../../components/Footer.jsx';

export default function Register() {
  const { register, loading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', role: 'RIDER' });
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.name.trim().length < 2) return setError('Name must be at least 2 characters');
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setError('Enter a valid email');
    if (form.password.length < 6) return setError('Password must be at least 6 characters');
    try {
      await register({ ...form, phone: form.phone || undefined });
      toast.success('Account created');
      navigate(form.role === 'CAPTAIN' ? '/captain/onboarding' : '/rider', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed');
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-neutral-100">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 px-4 py-10">
        <div>
          <h1 className="text-2xl font-black">Create account</h1>
          <p className="text-xs text-neutral-500">Demo only - no real rides or payments.</p>
        </div>
        <form onSubmit={submit} className="card space-y-3">
          <div>
            <label className="label" htmlFor="name">Name</label>
            <input id="name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="phone">Phone (optional)</label>
            <input id="phone" className="input" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input id="password" className="input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <div>
            <span className="label">I am a</span>
            <div className="grid grid-cols-2 gap-2">
              {['RIDER', 'CAPTAIN'].map((role) => (
                <button key={role} type="button"
                  className={`btn ${form.role === role ? 'bg-brand text-ink' : 'border border-neutral-300 bg-white'}`}
                  onClick={() => setForm({ ...form, role })}>{role === 'RIDER' ? 'Rider' : 'Captain'}</button>
              ))}
            </div>
          </div>
          {error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-danger">{error}</p> : null}
          <button className="btn-primary w-full" type="submit" disabled={loading}>
            {loading ? <Loader2 size={16} className="animate-spin" /> : null} Create account
          </button>
          <p className="text-center text-xs text-neutral-500">
            Already registered? <Link className="font-semibold underline" to="/login">Log in</Link>
          </p>
        </form>
      </div>
      <Footer />
    </div>
  );
}
