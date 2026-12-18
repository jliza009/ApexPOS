// src/pages/admin/Dashboard.jsx
import { useMemo, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { useApp } from '../../context/AppContext';
import { getSalesInRange, getSaleRevenue, getTopProducts, getInventory, getRAGStatus, daysFromNow, fmt, fmtDaysLeft, getBranch } from '../../data/helpers';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import { TrendingUp, AlertTriangle, Package, GitBranch, ShoppingCart, DollarSign } from 'lucide-react';

const CHART_COLORS = ['#00C896', '#6366f1', '#f59e0b', '#22c55e', '#ef4444'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface-card border border-white/10 rounded-xl px-4 py-2 text-xs shadow-xl">
      <p className="text-slate-400 mb-1">{label}</p>
      <p className="text-brand font-bold">{fmt(payload[0]?.value || 0)}</p>
    </div>
  );
};

function KPICard({ icon: Icon, label, value, sub, color = 'brand' }) {
  const accents = {
    brand: 'from-brand to-cyan-400',
    green: 'from-rag-green to-emerald-400',
    amber: 'from-rag-amber to-orange-400',
    red:   'from-rag-red to-rose-400',
    indigo:'from-indigo-400 to-purple-400',
  };
  return (
    <Card className="p-5 relative overflow-hidden hover:-translate-y-0.5 transition-transform duration-200">
      <div className={`absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r ${accents[color] || accents.brand}`} />
      <div className="flex items-start justify-between mb-3">
        <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${accents[color]} flex items-center justify-center`}>
          <Icon size={18} className="text-gray-900" />
        </div>
      </div>
      <div className="text-2xl font-black text-slate-100 tracking-tight truncate">{value}</div>
      <div className="text-sm text-slate-500 mt-0.5">{label}</div>
      {sub && <div className="text-xs text-slate-600 mt-1 truncate">{sub}</div>}
    </Card>
  );
}

export default function Dashboard() {
  const { state } = useApp();
  const { sales, branches, products, inventory } = state;

  const today = new Date().toISOString().split('T')[0];
  const weekStart = daysFromNow(-6);
  const monthStart = daysFromNow(-29);

  const todaySales  = useMemo(() => getSalesInRange(sales, today, today),           [sales]);
  const weekSales   = useMemo(() => getSalesInRange(sales, weekStart, today),       [sales]);
  const monthSales  = useMemo(() => getSalesInRange(sales, monthStart, today),      [sales]);

  const todayRev  = useMemo(() => todaySales.reduce((s, x) => s + getSaleRevenue(x, products), 0),  [todaySales, products]);
  const weekRev   = useMemo(() => weekSales.reduce((s, x) => s + getSaleRevenue(x, products), 0),   [weekSales, products]);
  const monthRev  = useMemo(() => monthSales.reduce((s, x) => s + getSaleRevenue(x, products), 0),  [monthSales, products]);

  // Expiry Warning threshold
  const expiryWarningDays = state.company.expiryWarningDays;

  // Best Selling Store calculation
  const bestBranch = useMemo(() => {
    let best = null;
    let max = -1;
    branches.filter(b => b.active).forEach(b => {
      const rev = sales.filter(s => s.branchId === b.id && s.status !== 'Voided').reduce((sum, s) => sum + getSaleRevenue(s, products), 0);
      if (rev > max) {
        max = rev;
        best = { branch: b, revenue: rev };
      }
    });
    return best;
  }, [sales, branches, products]);

  // Revenue trend (14 days)
  const revTrend = useMemo(() => {
    const data = [];
    for (let i = 13; i >= 0; i--) {
      const d = daysFromNow(-i);
      const dayS = getSalesInRange(sales, d, d);
      const rev = dayS.reduce((s, x) => s + getSaleRevenue(x, products), 0);
      const label = new Date(d).toLocaleDateString('en-KE', { month: 'short', day: 'numeric' });
      data.push({ date: label, revenue: Math.round(rev) });
    }
    return data;
  }, [sales, products]);

  // Branch pie chart (month)
  const branchRevData = useMemo(() => {
    return branches.filter(b => b.active).map(b => ({
      name: b.name,
      value: Math.round(monthSales.filter(s => s.branchId === b.id).reduce((sum, s) => sum + getSaleRevenue(s, products), 0)),
    }));
  }, [monthSales, branches, products]);

  // Daily Sales Revenue per Branch table mapping (past 7 days)
  const branchDailyRevenue = useMemo(() => {
    const dates = [];
    for (let i = 6; i >= 0; i--) {
      dates.push(daysFromNow(-i));
    }
    
    return dates.map(d => {
      const row = { date: new Date(d).toLocaleDateString('en-KE', { month: 'short', day: 'numeric' }) };
      branches.filter(b => b.active).forEach(b => {
        const daySales = sales.filter(s => s.branchId === b.id && s.createdAt.split('T')[0] === d && s.status !== 'Voided');
        const rev = daySales.reduce((sum, s) => sum + getSaleRevenue(s, products), 0);
        row[b.id] = rev;
      });
      return row;
    });
  }, [sales, branches, products]);

  // Expiry alerts
  const expiryAlerts = useMemo(() => {
    const alerts = [];
    for (const b of branches.filter(x => x.active)) {
      for (const p of products) {
        const inv = getInventory(inventory, b.id, p.id);
        for (const batch of inv.batches) {
          if (!batch.expiryDate) continue;
          const dLeft = Math.floor((new Date(batch.expiryDate) - new Date()) / 86400000);
          if (dLeft <= expiryWarningDays) alerts.push({ prod: p, branch: b, batch, dLeft });
        }
      }
    }
    return alerts.sort((a, b) => a.dLeft - b.dLeft);
  }, [branches, products, inventory, expiryWarningDays]);

  // Low stock
  const lowStock = useMemo(() => {
    const alerts = [];
    for (const b of branches.filter(x => x.active)) {
      for (const p of products) {
        const inv = getInventory(inventory, b.id, p.id);
        if (inv.qty <= p.lowStockThreshold) alerts.push({ prod: p, branch: b, qty: inv.qty });
      }
    }
    return alerts;
  }, [branches, products, inventory]);

  // Top products
  const topProds = useMemo(() => getTopProducts(monthSales, products), [monthSales, products]);

  // Branch RAG summary
  const branchRAG = useMemo(() => branches.filter(b => b.active).map(b => {
    let green = 0, amber = 0, red = 0;
    for (const p of products) {
      const s = getRAGStatus(inventory, b.id, p.id, products, expiryWarningDays);
      if (s.stock === 'green') green++;
      else if (s.stock === 'amber') amber++;
      else red++;
    }
    const total = green + amber + red || 1;
    return { branch: b, green, amber, red, total };
  }), [branches, products, inventory, expiryWarningDays]);

  return (
    <div className="space-y-6">
      {/* KPI row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <KPICard icon={DollarSign}    label="Today's Revenue"  value={fmt(todayRev)}   sub={`${todaySales.length} transactions`}   color="brand"  />
        <KPICard icon={TrendingUp}    label="This Week"        value={fmt(weekRev)}    sub={`${weekSales.length} transactions`}    color="green"  />
        <KPICard icon={ShoppingCart}  label="This Month"       value={fmt(monthRev)}   sub={`${monthSales.length} transactions`}   color="indigo" />
        <KPICard icon={AlertTriangle} label="Expiry Alerts"    value={expiryAlerts.length} sub="Across all branches"              color={expiryAlerts.length > 0 ? 'amber' : 'green'} />
        <KPICard icon={Package}       label="Low Stock"        value={lowStock.length} sub="Items below threshold"               color={lowStock.length > 0 ? 'red' : 'green'} />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 p-5">
          <p className="text-sm font-semibold text-slate-400 mb-4">📈 Revenue Trend — Last 14 Days</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={revTrend}>
                <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="revenue" stroke="#00C896" strokeWidth={2.5} dot={false} activeDot={{ r: 4, fill: '#00C896' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <p className="text-sm font-semibold text-slate-400 mb-4">🏪 Revenue by Branch (Month)</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={branchRevData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80}>
                  {branchRevData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <Legend iconType="circle" iconSize={8} formatter={v => <span className="text-xs text-slate-400">{v}</span>} />
                <Tooltip formatter={(v) => fmt(v)} contentStyle={{ background: '#101827', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Daily Sales Revenue per Branch Table Card */}
      <Card className="p-5">
        <p className="text-sm font-semibold text-slate-400 mb-4">🏪 Daily Sales Revenue per Branch (Past 7 Days)</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/7">
                <th className="px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase">Date</th>
                {branches.filter(b => b.active).map(b => (
                  <th key={b.id} className="px-4 py-2.5 text-xs font-semibold text-slate-500 uppercase text-right">{b.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {branchDailyRevenue.map((row, idx) => (
                <tr key={idx} className="border-b border-white/5 hover:bg-white/2 transition-colors">
                  <td className="px-4 py-3 text-xs text-slate-400 font-medium">{row.date}</td>
                  {branches.filter(b => b.active).map(b => (
                    <td key={b.id} className="px-4 py-3 text-sm font-bold text-slate-200 text-right">
                      {row[b.id] > 0 ? fmt(row[b.id]) : <span className="text-slate-600 font-normal">—</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Top Products */}
        <Card className="p-5">
          <p className="text-sm font-semibold text-slate-400 mb-4">🔥 Top Products (30 days)</p>
          <div className="space-y-3">
            {topProds.map((tp, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="text-base font-black text-slate-600 w-5">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-slate-200 truncate">{tp.product?.name}</div>
                  <div className="text-xs text-slate-600">{tp.qty} units sold</div>
                </div>
                <div className="w-20 bg-surface-input rounded-full h-1.5 overflow-hidden">
                  <div className="h-full bg-brand rounded-full" style={{ width: `${(tp.qty / (topProds[0]?.qty || 1)) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Active Alerts */}
        <Card className="p-5">
          <p className="text-sm font-semibold text-slate-400 mb-4">🚨 Active Alerts</p>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {expiryAlerts.slice(0, 4).map((a, i) => (
              <div key={i} className={`flex items-center gap-3 p-2.5 rounded-lg text-xs ${a.dLeft < 0 ? 'bg-rag-red/10' : 'bg-rag-amber/10'}`}>
                <span className="text-base shrink-0">{a.dLeft < 0 ? '🔴' : '🟡'}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-slate-200 truncate">{a.prod.name}</div>
                  <div className="text-slate-500">{a.branch.name} · {fmtDaysLeft(a.batch.expiryDate)}</div>
                </div>
              </div>
            ))}
            {lowStock.slice(0, 3).map((a, i) => (
              <div key={`ls${i}`} className="flex items-center gap-3 p-2.5 rounded-lg text-xs bg-rag-red/10">
                <span className="text-base shrink-0">📦</span>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-slate-200 truncate">{a.prod.name}</div>
                  <div className="text-slate-500">{a.branch.name} · {a.qty} units left</div>
                </div>
              </div>
            ))}
            {expiryAlerts.length === 0 && lowStock.length === 0 && (
              <p className="text-slate-600 text-xs">✅ No active alerts</p>
            )}
          </div>
        </Card>

        {/* Branch RAG */}
        <Card className="p-5">
          <p className="text-sm font-semibold text-slate-400 mb-4">📦 Inventory Health</p>
          <div className="space-y-3">
            {branchRAG.map(({ branch, green, amber, red, total }) => (
              <div key={branch.id}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-300 font-medium">{branch.name}</span>
                  <span className="text-slate-600 flex gap-3">
                    <span className="text-rag-green">🟢 {green}</span>
                    <span className="text-rag-amber">🟡 {amber}</span>
                    <span className="text-rag-red">🔴 {red}</span>
                  </span>
                </div>
                <div className="flex h-1.5 rounded-full overflow-hidden gap-0.5">
                  <div className="bg-rag-green rounded-l-full" style={{ width: `${(green / total) * 100}%` }} />
                  <div className="bg-rag-amber"               style={{ width: `${(amber / total) * 100}%` }} />
                  <div className="bg-rag-red rounded-r-full"  style={{ width: `${(red / total) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
