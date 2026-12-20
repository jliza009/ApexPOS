// src/pages/admin/Dashboard.jsx
import { useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, CartesianGrid } from 'recharts';
import { useApp } from '../../context/AppContext';
import { getSalesInRange, getSaleRevenue, getTopProducts, getInventory, getRAGStatus, daysFromNow, fmt, fmtDaysLeft } from '../../data/helpers';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import { TrendingUp, AlertTriangle, Package, ShoppingCart, DollarSign, Store } from 'lucide-react';

const LIGHT_CHART_COLORS = ['#14635C', '#FFCC41', '#22A06B', '#3B82F6', '#E05252'];
const DARK_CHART_COLORS  = ['#2DD4BF', '#FFCC41', '#4ADE80', '#60A5FA', '#F87171'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface-card border border-white/10 rounded-xl px-4 py-2.5 text-xs shadow-modal">
      <p className="text-slate-400 font-medium mb-1">{label}</p>
      <p className="text-brand font-extrabold text-sm">{fmt(payload[0]?.value || 0)}</p>
    </div>
  );
};

function KPICard({ icon: Icon, label, value, sub, tone = 'brand' }) {
  const tones = {
    brand:  'bg-brand brand-foreground shadow-glow-sm',
    accent: 'bg-accent accent-foreground shadow-button-sm',
    green:  'bg-rag-green-bg text-rag-green',
    amber:  'bg-rag-amber-bg text-rag-amber',
    red:    'bg-rag-red-bg text-rag-red',
  };
  return (
    <Card interactive className="p-5 flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${tones[tone] || tones.brand}`}>
          <Icon size={20} strokeWidth={2.2} />
        </div>
        {sub && (
          <span className="text-[11px] font-semibold text-slate-500 bg-surface-input px-2.5 py-1 rounded-full truncate max-w-[130px]">
            {sub}
          </span>
        )}
      </div>
      <div>
        <div className="text-2xl font-extrabold text-slate-100 tracking-tight truncate">{value}</div>
        <div className="text-xs font-semibold text-slate-500 mt-1">{label}</div>
      </div>
    </Card>
  );
}

export default function Dashboard() {
  const { state } = useApp();
  const { sales, branches, products, inventory, theme } = state;
  const isDark = theme === 'dark';

  const chartColors = isDark ? DARK_CHART_COLORS : LIGHT_CHART_COLORS;
  const lineColor = isDark ? '#2DD4BF' : '#14635C';
  const tickColor = isDark ? '#889AA0' : '#647278';
  const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(27,35,38,0.06)';

  const today = new Date().toISOString().split('T')[0];
  const weekStart = daysFromNow(-6);
  const monthStart = daysFromNow(-29);

  const todaySales  = useMemo(() => getSalesInRange(sales, today, today),      [sales, today]);
  const weekSales   = useMemo(() => getSalesInRange(sales, weekStart, today),  [sales, weekStart, today]);
  const monthSales  = useMemo(() => getSalesInRange(sales, monthStart, today), [sales, monthStart, today]);

  const todayRev  = useMemo(() => todaySales.reduce((s, x) => s + getSaleRevenue(x, products), 0),  [todaySales, products]);
  const weekRev   = useMemo(() => weekSales.reduce((s, x) => s + getSaleRevenue(x, products), 0),   [weekSales, products]);
  const monthRev  = useMemo(() => monthSales.reduce((s, x) => s + getSaleRevenue(x, products), 0),  [monthSales, products]);

  const expiryWarningDays = state.company.expiryWarningDays;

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

  const branchRevData = useMemo(() => {
    return branches.filter(b => b.active).map(b => ({
      name: b.name,
      value: Math.round(monthSales.filter(s => s.branchId === b.id).reduce((sum, s) => sum + getSaleRevenue(s, products), 0)),
    }));
  }, [monthSales, branches, products]);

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

  const topProds = useMemo(() => getTopProducts(monthSales, products), [monthSales, products]);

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
    <div className="space-y-6 lg:space-y-7">
      {/* KPI row — grouped summary metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 lg:gap-5">
        <KPICard icon={DollarSign}    label="Today's Revenue" value={fmt(todayRev)}     sub={`${todaySales.length} txns`} tone="brand"  />
        <KPICard icon={TrendingUp}    label="This Week"       value={fmt(weekRev)}      sub={`${weekSales.length} txns`}  tone="accent" />
        <KPICard icon={ShoppingCart}  label="This Month"      value={fmt(monthRev)}     sub={`${monthSales.length} txns`} tone="green"  />
        <KPICard icon={AlertTriangle} label="Expiry Alerts"   value={expiryAlerts.length} sub="All branches"              tone={expiryAlerts.length > 0 ? 'amber' : 'green'} />
        <KPICard icon={Package}       label="Low Stock"       value={lowStock.length}   sub="Below min"                   tone={lowStock.length > 0 ? 'red' : 'green'} />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2 p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-100">Revenue Trend</h2>
              <p className="text-xs text-slate-500 mt-0.5">Daily performance across the last 14 days</p>
            </div>
            <Badge variant="brand">14 Days</Badge>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={revTrend} margin={{ top: 6, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="date" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke={lineColor}
                  strokeWidth={3}
                  dot={false}
                  activeDot={{ r: 5, fill: '#FFCC41', stroke: lineColor, strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-100">By Branch</h2>
              <p className="text-xs text-slate-500 mt-0.5">Monthly revenue share</p>
            </div>
            <Store size={18} className="text-slate-400" />
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={branchRevData} dataKey="value" nameKey="name" cx="50%" cy="46%" innerRadius={52} outerRadius={80} paddingAngle={3}>
                  {branchRevData.map((_, i) => <Cell key={i} fill={chartColors[i % chartColors.length]} stroke="none" />)}
                </Pie>
                <Legend iconType="circle" iconSize={8} formatter={v => <span className="text-xs font-medium text-slate-400">{v}</span>} />
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Daily Sales Revenue per Branch Table Card */}
      <Card className="overflow-hidden">
        <div className="px-6 py-4 border-b border-white/7 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-100">Daily Revenue per Branch</h2>
            <p className="text-xs text-slate-500 mt-0.5">Past 7 days breakdown</p>
          </div>
          <Badge variant="muted">Weekly Matrix</Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface/45 border-b border-white/7">
                <th className="px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Date</th>
                {branches.filter(b => b.active).map(b => (
                  <th key={b.id} className="px-6 py-3.5 text-[11px] font-semibold text-slate-500 uppercase tracking-wider text-right">{b.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {branchDailyRevenue.map((row, idx) => (
                <tr key={idx} className="border-b border-white/5 last:border-b-0 surface-row-hover transition-colors">
                  <td className="px-6 py-3.5 text-xs text-slate-400 font-semibold">{row.date}</td>
                  {branches.filter(b => b.active).map(b => (
                    <td key={b.id} className="px-6 py-3.5 text-sm font-bold text-slate-100 text-right">
                      {row[b.id] > 0 ? fmt(row[b.id]) : <span className="text-slate-500 font-normal">—</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Bottom insights row — grouped cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Top Products */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-bold text-slate-100">Top Products</h2>
            <Badge variant="accent">30 Days</Badge>
          </div>
          <div className="space-y-4">
            {topProds.length === 0 ? (
              <p className="text-sm text-slate-500">No sales recorded yet.</p>
            ) : topProds.map((tp, i) => (
              <div key={i} className="flex items-center gap-3.5">
                <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0
                  ${i === 0 ? 'bg-accent accent-foreground' : 'bg-surface-input text-slate-400'}`}>
                  {i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-slate-100 truncate">{tp.product?.name}</div>
                  <div className="text-xs text-slate-500">{tp.qty} units sold</div>
                </div>
                <div className="w-20 bg-surface-input rounded-full h-2 overflow-hidden">
                  <div className="h-full bg-brand rounded-full" style={{ width: `${(tp.qty / (topProds[0]?.qty || 1)) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Active Alerts */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-bold text-slate-100">Active Alerts</h2>
            <Badge variant={expiryAlerts.length + lowStock.length > 0 ? 'amber' : 'green'}>
              {expiryAlerts.length + lowStock.length}
            </Badge>
          </div>
          <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
            {expiryAlerts.slice(0, 4).map((a, i) => (
              <div key={i} className={`flex items-center gap-3 p-3 rounded-xl text-xs ${a.dLeft < 0 ? 'bg-rag-red-bg' : 'bg-rag-amber-bg'}`}>
                <span className={`w-2 h-2 rounded-full shrink-0 ${a.dLeft < 0 ? 'bg-rag-red' : 'bg-rag-amber'}`} />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-slate-100 truncate">{a.prod.name}</div>
                  <div className="text-slate-500 mt-0.5">{a.branch.name} · {fmtDaysLeft(a.batch.expiryDate)}</div>
                </div>
              </div>
            ))}
            {lowStock.slice(0, 3).map((a, i) => (
              <div key={`ls${i}`} className="flex items-center gap-3 p-3 rounded-xl text-xs bg-rag-red-bg">
                <span className="w-2 h-2 rounded-full shrink-0 bg-rag-red" />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-slate-100 truncate">{a.prod.name}</div>
                  <div className="text-slate-500 mt-0.5">{a.branch.name} · {a.qty} units left</div>
                </div>
              </div>
            ))}
            {expiryAlerts.length === 0 && lowStock.length === 0 && (
              <div className="rounded-xl bg-rag-green-bg px-4 py-3 text-xs font-semibold text-rag-green">
                All branches are healthy — no active alerts.
              </div>
            )}
          </div>
        </Card>

        {/* Branch RAG */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-bold text-slate-100">Inventory Health</h2>
            <Badge variant="green">Live</Badge>
          </div>
          <div className="space-y-4">
            {branchRAG.map(({ branch, green, amber, red, total }) => (
              <div key={branch.id} className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-100 font-semibold">{branch.name}</span>
                  <span className="flex gap-2.5 font-semibold">
                    <span className="text-rag-green">{green} ok</span>
                    <span className="text-rag-amber">{amber} low</span>
                    <span className="text-rag-red">{red} out</span>
                  </span>
                </div>
                <div className="flex h-2 rounded-full overflow-hidden gap-0.5 bg-surface-input">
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
