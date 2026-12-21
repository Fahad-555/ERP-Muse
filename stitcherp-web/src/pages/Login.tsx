import { useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiErrorMessage, DEMO_MODE } from '../services/api';
import { DEMO_EMAIL, DEMO_PASSWORD } from '../services/demo';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';

export default function Login() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-full items-center justify-center bg-brand-950 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <img src="logo.svg" alt="StitchERP" className="mx-auto h-16 w-16 rounded-2xl" />
          <h1 className="mt-4 text-2xl font-bold text-white">StitchERP</h1>
          <p className="mt-1 text-sm text-emerald-200/80">Production Suite — sign in to continue</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white p-6 shadow-xl sm:p-8"
          noValidate
        >
          <h2 className="text-lg font-semibold text-slate-900">Sign in</h2>
          <p className="mt-1 text-sm text-slate-500">Use your StitchERP account email and password.</p>{DEMO_MODE && <p className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">Demo test login: {DEMO_EMAIL} / {DEMO_PASSWORD}</p>}

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700" role="alert">
              {error}
            </div>
          )}

          <div className="mt-5 space-y-4">
            <Input
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              label="Password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <Button type="submit" size="lg" loading={submitting} className="mt-6 w-full">
            Sign in
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-emerald-200/60">
          Home-textile &amp; garment manufacturing ERP
        </p>
      </div>
    </div>
  );
}
