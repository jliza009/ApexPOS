// src/pages/LoginPage.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, ShoppingBag, Sparkles, ArrowRight, Check, Building2, User, Lock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { Input, Select } from '../components/ui/Input';
import Button from '../components/ui/Button';
import ThemeToggle from '../components/ui/ThemeToggle';
import ToastContainer from '../components/ui/Toast';

export default function LoginPage() {
  const { state, dispatch, logAudit, showToast, reloadFromApi } = useApp();
  const navigate = useNavigate();
  const [mode, setMode] = useState('staff');
  const [empId, setEmpId] = useState('');
  const [pin, setPin] = useState('');
  const [selectedDemoRole, setSelectedDemoRole] = useState('');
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

  const applyDemoPin = (demoPin, roleLabel) => {
    setMode('staff');
    if (demoDomain) setSelectedDomainId(demoDomain.id);
    const matchingEmp = activeEmps.find((e) => e.role === roleLabel);
    setEmpId(matchingEmp ? matchingEmp.id : '');
    setPin(demoPin);
    setSelectedDemoRole(roleLabel);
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
      <div className="min-h-dvh bg-surface-base flex items-center justify-center">
        <div className="flex items-center gap-3 rounded-2xl bg-surface-card border border-white/10 px-5 py-3.5 shadow-card">
          <span className="h-2.5 w-2.5 rounded-full bg-brand animate-pulse" />
          <p className="text-slate-300 text-sm font-medium">Connecting to server…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh lg:h-dvh bg-surface-base flex items-center justify-center p-4 sm:p-6 relative overflow-x-hidden lg:overflow-hidden">
      {/* Zero-cost radial ambient glows (no blur filter repaints) */}
      <div
        className="pointer-events-none absolute -top-32 -right-32 h-[380px] w-[380px] rounded-full"
        style={{ background: 'radial-gradient(circle, rgb(var(--brand) / 0.14) 0%, transparent 70%)' }}
      />
      <div
        className="pointer-events-none absolute -bottom-32 -left-32 h-[360px] w-[360px] rounded-full"
        style={{ background: 'radial-gradient(circle, rgb(var(--accent) / 0.18) 0%, transparent 70%)' }}
      />

      <div className="relative z-10 w-full max-w-[860px] flex flex-col gap-4">
        {/* Top bar: Brand + Theme slider (no helper tag) */}
        <header className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand brand-foreground font-extrabold text-base shadow-glow-sm">
              A
            </div>
            <div className="text-xl font-extrabold tracking-tight text-slate-100">
              Apex<span className="text-brand">POS</span>
            </div>
          </div>
          <ThemeToggle />
        </header>

        {/* Main 2-column card container — fits comfortably in one viewport */}
        <div className="grid w-full items-stretch gap-4 sm:gap-5 lg:grid-cols-[0.95fr_1.05fr]">
          {/* Left: Compact Sign-In Credentials Card */}
          <section className="flex flex-col justify-center rounded-3xl border border-white/10 bg-surface-card p-6 sm:p-7 shadow-card">
            <div className="mx-auto w-full max-w-[320px]">
              <div className="mb-4 text-center">
                <h1 className="text-xl font-extrabold tracking-tight text-slate-100">
                  Welcome back
                </h1>
                <p className="mt-1 text-xs text-slate-400">
                  Sign in to access your workspace
                </p>
              </div>

              {!apiConnected && (
                <div className="mb-3.5 flex items-center justify-between gap-2 rounded-xl border border-rag-red/25 bg-rag-red-bg px-3.5 py-2.5 text-xs text-rag-red">
                  <span>
                    API offline. Run <code className="font-semibold">npm run dev:server</code>.
                  </span>
                  <Button type="button" variant="secondary" size="xs" onClick={() => reloadFromApi()} disabled={apiLoading}>
                    Retry
                  </Button>
                </div>
              )}

              {/* Soft-highlight segmented switcher */}
              <div className="mb-4 flex gap-1.5 rounded-xl bg-surface-input border border-white/10 p-1">
                <button
                  type="button"
                  onClick={() => { setMode('staff'); setError(''); }}
                  className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-all duration-200
                    ${mode === 'staff' ? 'segment-soft-active' : 'text-slate-400 hover:text-slate-100'}`}
                >
                  Staff Login
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('superadmin'); setError(''); setSelectedDemoRole(''); }}
                  className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-all duration-200
                    ${mode === 'superadmin' ? 'segment-soft-active' : 'text-slate-400 hover:text-slate-100'}`}
                >
                  Super Admin
                </button>
              </div>

              {mode === 'staff' ? (
                <form onSubmit={handleStaffLogin} className="space-y-3.5">
                  {activeDomains.length > 1 && (
                    <Select
                      label="Company"
                      icon={Building2}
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
                    icon={User}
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
                    icon={Lock}
                    type="password"
                    value={pin}
                    onChange={(e) => { setPin(e.target.value); setSelectedDemoRole(''); setError(''); }}
                    placeholder="Enter your PIN"
                    maxLength={6}
                  />

                  {error && (
                    <div className="bg-rag-red-bg border border-rag-red/25 rounded-xl px-3.5 py-2 text-xs font-medium text-rag-red">
                      {error}
                    </div>
                  )}

                  <div className="flex justify-center pt-1.5">
                    <Button type="submit" variant="primary" size="sm" className="min-w-[148px] px-7 py-2.5 text-sm" disabled={loading || !apiConnected}>
                      <span>{loading ? 'Signing in…' : 'Sign In'}</span>
                      {!loading && <ArrowRight size={15} />}
                    </Button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleSuperAdminLogin} className="space-y-3.5">
                  <Input
                    label="Username"
                    icon={User}
                    value={username}
                    onChange={(e) => { setUsername(e.target.value); setError(''); }}
                    autoComplete="username"
                    placeholder="Enter username"
                  />

                  <Input
                    label="Password"
                    icon={Lock}
                    type="password"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setError(''); }}
                    autoComplete="current-password"
                    placeholder="Enter password"
                  />

                  {error && (
                    <div className="bg-rag-red-bg border border-rag-red/25 rounded-xl px-3.5 py-2 text-xs font-medium text-rag-red">
                      {error}
                    </div>
                  )}

                  <div className="flex justify-center pt-1.5">
                    <Button type="submit" variant="primary" size="sm" className="min-w-[148px] px-7 py-2.5 text-sm" disabled={loading || !apiConnected}>
                      <span>{loading ? 'Signing in…' : 'Sign In'}</span>
                      {!loading && <ArrowRight size={15} />}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </section>

          {/* Right: Demo Credentials Card — always visible above the fold */}
          <aside
            className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-surface-card p-6 sm:p-7 shadow-card"
            aria-label="Demo login credentials"
          >
            <div
              className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full"
              style={{ background: 'radial-gradient(circle, rgb(var(--brand) / 0.14) 0%, transparent 70%)' }}
            />

            <div className="relative">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1 text-[11px] font-bold text-brand">
                <Sparkles size={12} />
                Demo workspace
              </span>
              <h2 className="mt-3 text-xl font-extrabold leading-snug tracking-tight text-slate-100">
                Try ApexPOS <span className="text-brand">instantly.</span>
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Explore checkout, live inventory, multi-branch reports, and daily stock reconciliation.
              </p>
            </div>

            {/* Demo PIN Quick-Fill Cards */}
            <div className="relative mt-5 rounded-2xl border border-white/10 bg-surface-input p-4 space-y-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  Demo Sign-In Details
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Tap a role to fill its PIN automatically
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  { role: 'Admin', pin: '2643', desc: 'Full management', Icon: ShieldCheck, badgeBg: 'bg-brand brand-foreground' },
                  { role: 'Cashier', pin: '4362', desc: 'POS terminal', Icon: ShoppingBag, badgeBg: 'bg-accent accent-foreground' },
                ].map(({ role, pin: demoPin, desc, Icon, badgeBg }) => {
                  const isSelected = selectedDemoRole === role && pin === demoPin;
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => applyDemoPin(demoPin, role)}
                      className={`group rounded-2xl border bg-surface-card p-3.5 text-left shadow-button-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover
                        ${isSelected ? 'border-brand ring-2 ring-brand/25' : 'border-white/10 hover:border-brand/40'}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`inline-flex h-8 w-8 items-center justify-center rounded-xl ${badgeBg} shadow-sm`}>
                          <Icon size={15} strokeWidth={2.2} />
                        </span>
                        {isSelected && (
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-rag-green-bg text-rag-green">
                            <Check size={11} strokeWidth={3} />
                          </span>
                        )}
                      </div>
                      <div className="mt-2.5 text-xs font-bold text-slate-100">{role}</div>
                      <div className="text-[10px] text-slate-400">{desc}</div>
                      <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-surface-input px-2.5 py-1 font-mono text-sm font-extrabold tracking-widest text-brand">
                        {demoPin}
                      </div>
                    </button>
                  );
                })}
              </div>

              <p className="text-[11px] leading-snug text-slate-400">
                Set Company to <strong className="text-slate-200">Demo</strong>, pick the matching employee, and click Sign In.
              </p>
            </div>

            <div className="relative mt-4 flex items-center justify-between text-[11px] text-slate-400">
              <span>Fast checkout · Live stock</span>
              <span className="font-semibold text-brand">ApexPOS</span>
            </div>
          </aside>
        </div>
      </div>

      <ToastContainer />
    </div>
  );
}
