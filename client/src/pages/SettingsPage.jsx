import { Monitor, Moon, Save, Sun } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { SUPPORTED_CURRENCIES } from '../utils/format.js';

export function SettingsPage() {
  const { user, updateProfile } = useAuth();
  const { preference, systemScheme, setThemePreference } = useTheme();
  const toast = useToast();

  const [name, setName] = useState(user?.name || '');
  const [currency, setCurrency] = useState(user?.currency || 'USD');
  const [monthlyBudgetGoal, setMonthlyBudgetGoal] = useState(String(user?.monthlyBudgetGoal ?? 2500));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const goal = Number(monthlyBudgetGoal);
    if (name.trim().length < 2) return setError('Name must be at least 2 characters.');
    if (!Number.isFinite(goal) || goal < 0) {
      return setError('Monthly budget goal must be 0 or greater.');
    }

    setSaving(true);
    try {
      await updateProfile({ name: name.trim(), currency, monthlyBudgetGoal: goal });
      toast.success('Profile preferences saved.');
    } catch (err) {
      setError(err.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Manage your account preferences, currency, and appearance.</p>
        </div>
      </div>

      <div className="dashboard-lower" style={{ gridTemplateColumns: 'minmax(0, 1.3fr) minmax(0, 1fr)' }}>
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Profile &amp; Preferences</h2>
              <p className="card-subtitle">Signed in as {user?.email}</p>
            </div>
          </div>

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            {error ? (
              <div className="alert alert-error" role="alert">
                {error}
              </div>
            ) : null}

            <div className="field">
              <label htmlFor="settings-name">Full name</label>
              <input
                id="settings-name"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-grid">
              <div className="field">
                <label htmlFor="settings-currency">Display currency</label>
                <select
                  id="settings-currency"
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

              <div className="field">
                <label htmlFor="settings-goal">Overall monthly spending goal</label>
                <input
                  id="settings-goal"
                  className="input tabular"
                  type="number"
                  min="0"
                  step="50"
                  value={monthlyBudgetGoal}
                  onChange={(e) => setMonthlyBudgetGoal(e.target.value)}
                />
              </div>
            </div>

            <div>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={15} />
                <span>{saving ? 'Saving…' : 'Save Preferences'}</span>
              </button>
            </div>
          </form>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Appearance</h2>
              <p className="card-subtitle">Choose how SpendWise looks on this device</p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              { id: 'system', label: `System (currently ${systemScheme})`, icon: Monitor },
              { id: 'light', label: 'Light mode', icon: Sun },
              { id: 'dark', label: 'Dark mode', icon: Moon },
            ].map(({ id, label, icon: Icon }) => {
              const active = preference === id;
              return (
                <button
                  key={id}
                  type="button"
                  className={`btn ${active ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ justifyContent: 'flex-start' }}
                  onClick={() => setThemePreference(id)}
                  aria-pressed={active}
                >
                  <Icon size={16} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
}
