// src/pages/admin/BranchRevenue.jsx
import { useEffect, useState } from 'react';
import { Download, CalendarRange } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { fmt } from '../../data/helpers';
import Button from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';
import DataTable, { Th, Td, Tr } from '../../components/ui/Table';
import Badge from '../../components/ui/Badge';

function pct(n) {
  return `${Number(n).toFixed(1)}%`;
}

function downloadCsv(report) {
  const lines = [];
  lines.push(`ApexPOS Branch Revenue — ${report.period} (${report.from} to ${report.to})`);
  for (const section of report.sections) {
    lines.push('');
    lines.push(section.periodLabel);
    lines.push('Branch,Stockholding,Stock Conversion Rate,Cash,M-Pesa,PDQ,Total Sales');
    for (const row of section.rows) {
      lines.push(
        [
          row.branch,
          row.stockholding.toFixed(2),
          pct(row.stockConversionRate),
          row.cash.toFixed(2),
          row.mpesa.toFixed(2),
          row.pdq.toFixed(2),
          row.totalSales.toFixed(2),
        ].join(',')
      );
    }
    const t = section.totals;
    lines.push(
      [
        'TOTAL',
        t.stockholding.toFixed(2),
        pct(t.stockConversionRate),
        t.cash.toFixed(2),
        t.mpesa.toFixed(2),
        t.pdq.toFixed(2),
        t.totalSales.toFixed(2),
      ].join(',')
    );
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `branch-revenue-${report.period}-${report.from}-${report.to}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function BranchRevenue() {
  const { state, showToast } = useApp();
  const [period, setPeriod] = useState('daily');
  const [from, setFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [to, setTo] = useState(() => new Date().toISOString().split('T')[0]);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    if (!state.apiConnected || !state.domainId) {
      showToast('Connect to the API and select a domain to load reports', 'warning');
      return;
    }
    setLoading(true);
    try {
      const data = await api.branchRevenueReport({
        period,
        from,
        to,
        domainId: state.domainId,
      });
      setReport(data);
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (state.apiConnected) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.apiConnected]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Branch Revenue</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Sales by branch with stockholding and conversion rate — daily, weekly, or monthly
          </p>
        </div>
        {report && (
          <Button variant="secondary" onClick={() => downloadCsv(report)}>
            <Download size={16} /> Download CSV
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-3 items-end mb-6 p-4 bg-surface-card border border-white/7 rounded-2xl">
        <Select label="Report period" value={period} onChange={(e) => setPeriod(e.target.value)}>
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
        </Select>
        <Input label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Input label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        <Button variant="primary" onClick={load} disabled={loading}>
          <CalendarRange size={16} /> {loading ? 'Loading…' : 'Generate report'}
        </Button>
        {!state.apiConnected && <Badge variant="amber">API offline</Badge>}
      </div>

      {!report?.sections?.length ? (
        <p className="text-slate-500 text-sm">No data for the selected range. Complete sales in checkout or widen the date range.</p>
      ) : (
        <div className="space-y-8">
          {report.sections.map((section) => (
            <div key={section.periodKey}>
              <h2 className="text-lg font-bold text-slate-200 mb-3">{section.periodLabel}</h2>
              <DataTable>
                <table className="w-full">
                  <thead>
                    <tr>
                      <Th>Branch</Th>
                      <Th>Stockholding</Th>
                      <Th>Stock conversion rate</Th>
                      <Th>Cash</Th>
                      <Th>M-Pesa</Th>
                      <Th>PDQ</Th>
                      <Th>Total sales</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {section.rows.map((row) => (
                      <Tr key={row.branchId}>
                        <Td className="font-semibold">{row.branch}</Td>
                        <Td>{fmt(row.stockholding)}</Td>
                        <Td>{pct(row.stockConversionRate)}</Td>
                        <Td>{fmt(row.cash)}</Td>
                        <Td>{fmt(row.mpesa)}</Td>
                        <Td>{fmt(row.pdq)}</Td>
                        <Td className="font-bold text-brand">{fmt(row.totalSales)}</Td>
                      </Tr>
                    ))}
                    <Tr>
                      <Td className="font-bold">Total</Td>
                      <Td className="font-bold">{fmt(section.totals.stockholding)}</Td>
                      <Td className="font-bold">{pct(section.totals.stockConversionRate)}</Td>
                      <Td className="font-bold">{fmt(section.totals.cash)}</Td>
                      <Td className="font-bold">{fmt(section.totals.mpesa)}</Td>
                      <Td className="font-bold">{fmt(section.totals.pdq)}</Td>
                      <Td className="font-bold text-brand">{fmt(section.totals.totalSales)}</Td>
                    </Tr>
                  </tbody>
                </table>
              </DataTable>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
