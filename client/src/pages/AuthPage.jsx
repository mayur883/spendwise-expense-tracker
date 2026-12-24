import { BarChart3, PiggyBank, ShieldCheck, Sparkles, Wallet } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { SUPPORTED_CURRENCIES } from '../utils/format.js';

export function AuthPage() {
  const { login, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) return setError('Please enter your email address.');
    if (password.length < (mode === 'register' ? 8 : 1)) {
      return setError(
        mode === 'register'
          ? 'Password must be at least 8 characters.'
          : 'Please enter your password.'
      );
    }
    if (mode === 'register' && name.trim().length < 2) {
      return setError('Please enter your full name.');
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
        toast.success('Welcome back to SpendWise!');
      } else {
        await register({ name: name.trim(), email: email.trim(), password, currency });
        toast.success('Account created! Default categories are ready.');
      }
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      await login('demo@spendwise.app', 'Demo1234!');
      toast.info('Signed in to the seeded demo account.');
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Demo account is unavailable.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-hero" aria-label="SpendWise overview">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="brand-mark">
            <Wallet size={20} />
          </div>
          <span className="brand-name" style={{ fontSize: 20, color: '#ffffff' }}>
            SpendWise
          </span>
        </div>

        <div style={{ position: 'relative', zIndex: 1 }}>
          <h1>Know where every dollar goes.</h1>
          <p>
            A calm, practical workspace to log income and expenses, stay ahead of monthly
            category budgets, and spot spending trends before month-end.
          </p>

          <div className="hero-points">
            <div className="hero-point">
              <BarChart3 size={20} style={{ color: '#34d399', flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Real-time MongoDB Analytics</strong>
                <span>6-month cashflow trends, category breakdowns, and savings rates.</span>
              </div>
            </div>
            <div className="hero-point">
              <PiggyBank size={20} style={{ color: '#34d399', flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Smart Monthly Budgets</strong>
                <span>Automatic 80% warning &amp; over-budget alerts with one-click month copy.</span>
              </div>
            </div>
            <div className="hero-point">
              <ShieldCheck size={20} style={{ color: '#34d399', flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Clean Full-Stack Architecture</strong>
                <span>JWT auth, Zod validation, safe CSV export, and zero-setup dev mode.</span>
              </div>
            </div>
          </div>
        </div>

        <div style={{ fontSize: 12.5, color: 'rgba(241, 245, 249, 0.6)' }}>
          Built with MongoDB · Express.js · React · Node.js
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <div style={{ marginBottom: 20 }}>
            <h2 style={{ fontSize: 22, fontWeight: 800 }}>
              {mode === 'login' ? 'Sign in to SpendWise' : 'Create your account'}
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: 13.5, marginTop: 4 }}>
              {mode === 'login'
                ? 'Manage your personal finances and monthly budgets.'
                : 'Start tracking expenses with pre-configured categories.'}
            </p>
          </div>

          <div className="segmented" style={{ marginBottom: 20 }}>
            <button
              type="button"
              className={mode === 'login' ? 'active-neutral' : ''}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={mode === 'register' ? 'active-neutral' : ''}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Create Account
            </button>
          </div>

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            {error ? (
              <div className="alert alert-error" role="alert">
                {error}
              </div>
            ) : null}

            {mode === 'register' ? (
              <div className="field">
                <label htmlFor="auth-name">Full name</label>
                <input
                  id="auth-name"
                  className="input"
                  autoComplete="name"
                  placeholder="Alex Morgan"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            ) : null}

            <div className="field">
              <label htmlFor="auth-email">Email address</label>
              <input
                id="auth-email"
                className="input"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                className="input"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {mode === 'register' ? (
              <div className="field">
                <label htmlFor="auth-currency">Default currency</label>
                <select
                  id="auth-currency"
                  className="select"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  {SUPPORTED_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? 'Please wait…'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Free Account'}
            </button>
          </form>

          <div className="divider">or explore immediately</div>

          <button
            type="button"
            className="btn btn-secondary"
            style={{ width: '100%' }}
            onClick={handleDemoLogin}
            disabled={submitting}
          >
            <Sparkles size={16} style={{ color: 'var(--primary)' }} />
            <span>Try Demo Account</span>
          </button>
          <p className="field-hint" style={{ textAlign: 'center', marginTop: 8 }}>
            Demo: <code>demo@spendwise.app</code> / <code>Demo1234!</code>
          </p>
        </div>
      </section>
    </div>
  );
}
