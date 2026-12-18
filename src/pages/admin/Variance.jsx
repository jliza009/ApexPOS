// src/pages/admin/Variance.jsx
import { useApp } from '../../context/AppContext';
import { getEmployee, getBranch, getProduct, getInventory, fmtDateTime } from '../../data/helpers';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Download } from 'lucide-react';

export default function Variance() {
  const { state } = useApp();
  const { stocktakes, branches, employees, products, inventory } = state;

  // Latest stocktake per branch
  const latestByBranch = {};
  for (const stk of stocktakes) {
    if (!latestByBranch[stk.branchId] || stk.createdAt > latestByBranch[stk.branchId].createdAt) {
      latestByBranch[stk.branchId] = stk;
    }
  }

  const entries = Object.values(latestByBranch);

  const downloadPDF = (stk, branch, submitter, rows) => {
    try {
      const w = window.open('', '_blank', 'width=800,height=600');
      if (!w) {
        alert('Popup blocker active! Please allow popups for this site to download the PDF report.');
        return;
      }
      const content = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Variance Report - ${branch?.name}</title>
          <style>
            body { font-family: system-ui, -apple-system, sans-serif; padding: 40px; color: #1e293b; background: #fff; }
            .header { border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 20px; }
            .title { font-size: 24px; font-weight: bold; margin: 0; color: #0f172a; }
            .subtitle { font-size: 14px; color: #64748b; margin-top: 5px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { text-align: left; padding: 10px; border-bottom: 2px solid #cbd5e1; font-size: 12px; text-transform: uppercase; color: #475569; }
            td { padding: 12px 10px; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
            .text-right { text-align: right; }
            .red { color: #dc2626; font-weight: bold; }
            .green { color: #16a34a; font-weight: bold; }
            .neutral { color: #64748b; }
            .summary { display: flex; gap: 20px; margin-top: 15px; font-size: 13px; font-weight: 500; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1 class="title">${state.company.name} — Variance Report</h1>
            <p class="subtitle">Store: ${branch?.name} | Submitter: ${submitter?.name} | Date: ${new Date(stk.createdAt).toLocaleString()}</p>
          </div>
          
          <div class="summary">
            <div>Shortages: ${rows.filter(r => r.diff < 0).length} items</div>
            <div>Surpluses: ${rows.filter(r => r.diff > 0).length} items</div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th class="text-right">Expected</th>
                <th class="text-right">Counted</th>
                <th class="text-right">Variance</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map(r => `
                <tr>
                  <td><strong>${r.prod?.name || 'Unknown'}</strong></td>
                  <td><code>${r.prod?.sku || '—'}</code></td>
                  <td class="text-right">${r.expected}</td>
                  <td class="text-right">${r.counted}</td>
                  <td class="text-right ${r.diff < 0 ? 'red' : r.diff > 0 ? 'green' : 'neutral'}">
                    ${r.diff > 0 ? '+' : ''}${r.diff}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          
          <script>
            window.onload = () => {
              window.print();
              window.close();
            };
          </script>
        </body>
        </html>
      `;
      w.document.write(content);
      w.document.close();
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF. Check browser console for errors.');
    }
  };

  if (entries.length === 0) {
    return (
      <div>
        <h1 className="text-2xl font-bold text-slate-100 mb-6">Variance Report</h1>
        <Card className="flex flex-col items-center justify-center py-20">
          <div className="text-5xl mb-4 opacity-30">📊</div>
          <p className="text-slate-500">No stocktake data yet. Run a stocktake from the Stocktake page.</p>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-100">Variance Report</h1>
        <p className="text-sm text-slate-500 mt-0.5">Expected vs physically counted stock from daily stocktakes</p>
      </div>

      <div className="space-y-6">
        {entries.map(stk => {
          const branch = getBranch(stk.branchId, branches);
          const submitter = getEmployee(stk.submittedBy, employees);

          const rows = Object.entries(stk.counts).map(([prodId, counted]) => {
            const prod = getProduct(prodId, products);
            const expected = getInventory(inventory, stk.branchId, prodId).qty;
            const diff = counted - expected;
            return { prod, counted, expected, diff };
          }).sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));

          const shortages = rows.filter(r => r.diff < 0).length;
          const surpluses = rows.filter(r => r.diff > 0).length;

          return (
            <Card key={stk.id} className="overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-white/7 flex-wrap gap-4">
                <div>
                  <h3 className="font-bold text-slate-100">🏪 {branch?.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Stocktake: {fmtDateTime(stk.createdAt)} · By {submitter?.name}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex gap-2">
                    {shortages > 0 && <Badge variant="red">⚠️ {shortages} shortage{shortages > 1 ? 's' : ''}</Badge>}
                    {surpluses > 0 && <Badge variant="green">✅ {surpluses} surplus{surpluses > 1 ? 'es' : ''}</Badge>}
                    {shortages === 0 && surpluses === 0 && <Badge variant="green">✅ No discrepancies</Badge>}
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => downloadPDF(stk, branch, submitter, rows)}>
                    <Download size={13} /> PDF
                  </Button>
                </div>
              </div>
              <table className="w-full">
                <thead>
                  <tr className="bg-surface/50 border-b border-white/7">
                    <th className="px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Product</th>
                    <th className="px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500 text-right">Expected</th>
                    <th className="px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500 text-right">Counted</th>
                    <th className="px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500 text-right">Variance</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={i} className={`border-t border-white/5 ${row.diff < 0 ? 'bg-rag-red/5' : row.diff > 0 ? 'bg-rag-green/5' : ''}`}>
                      <td className="px-5 py-3 text-sm font-medium text-slate-200">{row.prod?.name || 'Unknown'}</td>
                      <td className="px-5 py-3 text-sm text-slate-400 text-right">{row.expected}</td>
                      <td className="px-5 py-3 text-sm font-semibold text-right">{row.counted}</td>
                      <td className={`px-5 py-3 text-sm font-bold text-right
                        ${row.diff < 0 ? 'text-rag-red' : row.diff > 0 ? 'text-rag-green' : 'text-slate-600'}`}>
                        {row.diff > 0 ? '+' : ''}{row.diff}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
