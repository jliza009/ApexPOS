// src/pages/LoginPage.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { Input, Select } from '../components/ui/Input';
import Button from '../components/ui/Button';
import ToastContainer from '../components/ui/Toast';

export default function LoginPage() {
  const { state, dispatch, logAudit, showToast, reloadFromApi } = useApp();
  const navigate = useNavigate();
  const [mode, setMode] = useState('staff');
  const [empId, setEmpId] = useState('');
  const [pin, setPin] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [selectedDomainId, setSelectedDomainId] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { employees, apiConnected, apiLoading, domains, domainId } = state;
  const activeDomains = domains.filter((d) => d.active);
  const loginDomainId = selectedDomainId || domainId || activeDomains[0]?.id || '';
  const activeEmps = employees.filter((e) => e.active);
  const demoDomain = activeDomains.find((d) => /demo/i.test(`${d.name} ${d.code}`));

  const applyDemoPin = (demoPin) => {
    setMode('staff');
    if (demoDomain) setSelectedDomainId(demoDomain.id);
    setEmpId('');
    setPin(demoPin);
    setError('');
  };

  useEffect(() => {
    if (mode !== 'staff' || !loginDomainId || !apiConnected) return;
    reloadFromApi(loginDomainId, true);
  }, [mode, loginDomainId, apiConnected, reloadFromApi]);

  const handleStaffLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!apiConnected) { setError('Cannot reach the API server. Check that the backend is running.'); return; }
    if (!loginDomainId) { setError('No active domain configured. Sign in as Super Admin to create one.'); return; }
    if (!empId) { setError('Please select an employee'); return; }
    if (!pin) { setError('Please enter your PIN'); return; }

    setLoading(true);
    try {
      const { session } = await api.loginStaff(empId, pin, loginDomainId);
      dispatch({ type: 'SET_SESSION', payload: session });
      await reloadFromApi(session.domainId);
      logAudit('LOGIN', `${session.name} (${session.role}) logged in`, session.branchId);
      showToast(`Welcome back, ${session.name.split(' ')[0]}!`, 'success');
      navigate(session.role === 'Admin' ? '/admin/dashboard' : '/cashier/checkout');
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSuperAdminLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!apiConnected) { setError('Cannot reach the API server. Check that the backend is running.'); return; }
    if (!username.trim()) { setError('Username is required'); return; }
    if (!password) { setError('Password is required'); return; }

    setLoading(true);
    try {
      const { session } = await api.loginSuperAdmin(username.trim(), password);
      dispatch({ type: 'SET_SESSION', payload: session });
      await reloadFromApi();
      logAudit('LOGIN', `${session.name} (SuperAdmin) logged in`);
      showToast(`Welcome, ${session.name.split(' ')[0]}!`, 'success');
      navigate('/superadmin/domains');
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  if (apiLoading) {
    return (
      <div className="min-h-screen bg-surface-base flex items-center justify-center">
        <p className="text-slate-400 text-sm">Connecting to server…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-base flex items-center justify-center p-4 py-8 relative overflow-x-hidden">
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-brand/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-[460px] relative z-10 space-y-4">
        <div className="bg-white/4 backdrop-blur-xl border border-white/8 rounded-3xl p-10 shadow-2xl">
          <div className="flex items-center justify-center gap-3 mb-8">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand to-cyan-400 flex items-center justify-center font-black text-xl text-gray-900 shadow-glow">
              A
            </div>
            <div className="text-3xl font-black text-slate-100">
              Apex<span className="text-brand">POS</span>
            </div>
          </div>

          <h2 className="text-xl font-bold text-center text-slate-100 mb-1">Welcome back</h2>
          <p className="text-sm text-slate-500 text-center mb-6">Sign in to your workspace</p>

          {!apiConnected && (
            <div className="mb-6 bg-rag-red/10 border border-rag-red/25 rounded-lg px-4 py-3 text-sm text-rag-red space-y-3">
              <p>API server unavailable. Start the backend with <code className="text-rag-red/90">npm run dev:server</code> from the project root.</p>
              <Button type="button" variant="secondary" size="sm" onClick={() => reloadFromApi()} disabled={apiLoading}>
                {apiLoading ? 'Connecting…' : 'Retry connection'}
              </Button>
            </div>
          )}

          <div className="flex gap-1 p-1 bg-surface-input rounded-xl mb-6">
            <button
              type="button"
              onClick={() => { setMode('staff'); setError(''); }}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${mode === 'staff' ? 'bg-brand text-gray-900' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Staff
            </button>
            <button
              type="button"
              onClick={() => { setMode('superadmin'); setError(''); }}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${mode === 'superadmin' ? 'bg-brand text-gray-900' : 'text-slate-400 hover:text-slate-200'}`}
            >
              Super Admin
            </button>
          </div>

          {mode === 'staff' ? (
            <form onSubmit={handleStaffLogin} className="space-y-4">
              {activeDomains.length > 1 && (
                <Select
                  label="Domain"
                  value={loginDomainId}
                  onChange={(e) => { setSelectedDomainId(e.target.value); setEmpId(''); setError(''); }}
                >
                  {activeDomains.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </Select>
              )}

              <Select
                label="Employee"
                value={empId}
                onChange={(e) => { setEmpId(e.target.value); setError(''); }}
                disabled={!loginDomainId}
              >
                <option value="">— Choose employee —</option>
                {activeEmps.map((e) => (
                  <option key={e.id} value={e.id}>{e.name} ({e.role})</option>
                ))}
              </Select>

              <Input
                label="PIN"
                type="password"
                value={pin}
                onChange={(e) => { setPin(e.target.value); setError(''); }}
                placeholder="Enter your PIN"
                maxLength={6}
              />

              {error && (
                <div className="bg-rag-red/10 border border-rag-red/25 rounded-lg px-4 py-2.5 text-sm text-rag-red">
                  {error}
                </div>
              )}

              <Button type="submit" variant="primary" size="lg" className="w-full mt-2" disabled={loading || !apiConnected}>
                {loading ? 'Signing in…' : 'Sign In →'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleSuperAdminLogin} className="space-y-4">
              <Input
                label="Username"
                value={username}
                onChange={(e) => { setUsername(e.target.value); setError(''); }}
                autoComplete="username"
              />

              <Input
                label="Password"
                type="password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(''); }}
                autoComplete="current-password"
              />

              {error && (
                <div className="bg-rag-red/10 border border-rag-red/25 rounded-lg px-4 py-2.5 text-sm text-rag-red">
                  {error}
                </div>
              )}

              <Button type="submit" variant="primary" size="lg" className="w-full mt-2" disabled={loading || !apiConnected}>
                {loading ? 'Signing in…' : 'Sign In →'}
              </Button>
            </form>
          )}
        </div>

        <section className="bg-surface-card/90 border border-white/8 rounded-2xl p-5 shadow-xl" aria-label="Demo login credentials">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-100">Try the demo</h2>
              <p className="text-xs text-slate-400 mt-1">
                Select the Demo company, then choose its matching pre-created employee.
              </p>
            </div>
            <span className="text-[10px] uppercase tracking-wider font-bold text-brand bg-brand/10 rounded-full px-2.5 py-1">
              Demo access
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => applyDemoPin('2643')}
              className="text-left bg-surface-input border border-white/8 hover:border-brand/40 rounded-xl p-3 transition-colors"
            >
              <span className="block text-xs font-semibold text-slate-200">Admin account</span>
              <span className="block text-xs text-brand font-mono mt-2">PIN: 2643</span>
            </button>
            <button
              type="button"
              onClick={() => applyDemoPin('4362')}
              className="text-left bg-surface-input border border-white/8 hover:border-brand/40 rounded-xl p-3 transition-colors"
            >
              <span className="block text-xs font-semibold text-slate-200">Cashier account</span>
              <span className="block text-xs text-brand font-mono mt-2">PIN: 4362</span>
            </button>
          </div>
        </section>
      </div>

      <ToastContainer />
    </div>
  );
}
