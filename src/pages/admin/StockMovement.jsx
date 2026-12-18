// src/pages/admin/StockMovement.jsx
import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { getBranch, getInventory, fmt } from '../../data/helpers';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { Select } from '../../components/ui/Input';
import { FileText, ArrowRight, TrendingDown } from 'lucide-react';

export default function StockMovement() {
  const { state } = useApp();
  const { branches, products, sales, goodsReceiving, transfers, adjustments, stocktakes, inventory } = state;

  const activeBranches = branches.filter(b => b.active);
  const [selectedBranch, setSelectedBranch] = useState(activeBranches[0]?.id || '');
  
  // Default to today's date in local YYYY-MM-DD
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);

  // Compute structured stock movements per product for the selected date
  const getReconciliation = () => {
    const dateStr = selectedDate;
    const startOfSelectedDay = new Date(dateStr + 'T00:00:00');
    const endOfSelectedDay = new Date(dateStr + 'T23:59:59.999');

    return products.map(prod => {
      const currentQty = getInventory(inventory, selectedBranch, prod.id).qty;

      // 1. Calculate changes ON the selected date
      let salesOn = 0;
      let receivedOn = 0;
      let transfersOn = 0;
      let adjustmentsOn = 0;

      // Sales on date
      sales.forEach(s => {
        if (s.status === 'Voided' || s.branchId !== selectedBranch) return;
        const sDate = new Date(s.createdAt);
        if (sDate >= startOfSelectedDay && sDate <= endOfSelectedDay) {
          const item = s.items.find(i => i.productId === prod.id);
          if (item) salesOn += item.qty;
        }
      });

      // Received on date
      goodsReceiving.forEach(gr => {
        if (gr.branchId !== selectedBranch) return;
        const grDate = new Date(gr.createdAt);
        if (grDate >= startOfSelectedDay && grDate <= endOfSelectedDay) {
          const item = gr.items.find(i => i.productId === prod.id);
          if (item) receivedOn += item.qty;
        }
      });

      // Transfers on date
      transfers.forEach(tf => {
        if (tf.status !== 'Confirmed') return;
        const tfDate = new Date(tf.confirmedAt || tf.createdAt);
        if (tfDate >= startOfSelectedDay && tfDate <= endOfSelectedDay) {
          if (tf.fromBranchId === selectedBranch) {
            const item = tf.items.find(i => i.productId === prod.id);
            if (item) transfersOn -= item.qty; // Outbound
          }
          if (tf.toBranchId === selectedBranch) {
            const item = tf.items.find(i => i.productId === prod.id);
            if (item) transfersOn += item.qty; // Inbound
          }
        }
      });

      // Adjustments on date
      adjustments.forEach(adj => {
        if (adj.branchId !== selectedBranch) return;
        const adjDate = new Date(adj.createdAt);
        if (adjDate >= startOfSelectedDay && adjDate <= endOfSelectedDay) {
          if (adj.productId === prod.id) {
            adjustmentsOn += adj.qtyChange;
          }
        }
      });

      // 2. Calculate changes AFTER the selected date (to rollback currentQty to selected day's closing stock)
      let salesAfter = 0;
      let receivedAfter = 0;
      let transfersAfter = 0;
      let adjustmentsAfter = 0;

      sales.forEach(s => {
        if (s.status === 'Voided' || s.branchId !== selectedBranch) return;
        if (new Date(s.createdAt) > endOfSelectedDay) {
          const item = s.items.find(i => i.productId === prod.id);
          if (item) salesAfter += item.qty;
        }
      });

      goodsReceiving.forEach(gr => {
        if (gr.branchId !== selectedBranch) return;
        if (new Date(gr.createdAt) > endOfSelectedDay) {
          const item = gr.items.find(i => i.productId === prod.id);
          if (item) receivedAfter += item.qty;
        }
      });

      transfers.forEach(tf => {
        if (tf.status !== 'Confirmed') return;
        const tfDate = new Date(tf.confirmedAt || tf.createdAt);
        if (tfDate > endOfSelectedDay) {
          if (tf.fromBranchId === selectedBranch) {
            const item = tf.items.find(i => i.productId === prod.id);
            if (item) transfersAfter -= item.qty;
          }
          if (tf.toBranchId === selectedBranch) {
            const item = tf.items.find(i => i.productId === prod.id);
            if (item) transfersAfter += item.qty;
          }
        }
      });

      adjustments.forEach(adj => {
        if (adj.branchId !== selectedBranch) return;
        if (new Date(adj.createdAt) > endOfSelectedDay) {
          if (adj.productId === prod.id) {
            adjustmentsAfter += adj.qtyChange;
          }
        }
      });

      // Mathematical rollback:
      // Closing = Current - Received(after) + Sales(after) - Transfers(after) - Adjustments(after)
      const closingStock = currentQty - receivedAfter + salesAfter - transfersAfter - adjustmentsAfter;

      // Opening Stock = Closing Stock - Received(on) + Sales(on) - Transfers(on) - Adjustments(on)
      const openingStock = closingStock - receivedOn + salesOn - transfersOn - adjustmentsOn;

      // Physical Count submitted on that day
      let physicalCount = null;
      const stkOnDay = stocktakes.find(stk => {
        if (stk.branchId !== selectedBranch) return false;
        const stkDate = stk.createdAt.split('T')[0];
        return stkDate === dateStr;
      });
      if (stkOnDay && stkOnDay.counts[prod.id] !== undefined) {
        physicalCount = stkOnDay.counts[prod.id];
      }

      const variance = physicalCount !== null ? physicalCount - closingStock : null;

      return {
        prod,
        openingStock,
        receivedOn,
        salesOn,
        transfersOn,
        adjustmentsOn,
        closingStock,
        physicalCount,
        variance
      };
    });
  };

  const rows = getReconciliation();
  const currentBranch = getBranch(selectedBranch, branches);

  // Compute variance totals
  const totalVariance = rows.reduce((sum, r) => sum + (r.variance || 0), 0);
  const itemsWithDiscrepancy = rows.filter(r => r.variance !== null && r.variance !== 0).length;

  const downloadReport = () => {
    try {
      const w = window.open('', '_blank', 'width=950,height=600');
      if (!w) {
        alert('Popup blocker active! Please allow popups to download this report.');
        return;
      }

      const content = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Daily Stock Reconciliation - ${currentBranch?.name}</title>
          <style>
            body { font-family: system-ui, -apple-system, sans-serif; padding: 40px; color: #1e293b; background: #fff; }
            .header { border-bottom: 2px solid #e2e8f0; padding-bottom: 15px; margin-bottom: 20px; }
            .title { font-size: 22px; font-weight: bold; margin: 0; color: #0f172a; }
            .subtitle { font-size: 13px; color: #64748b; margin-top: 5px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { text-align: right; padding: 10px; border-bottom: 2px solid #cbd5e1; font-size: 11px; text-transform: uppercase; color: #475569; }
            th.text-left, td.text-left { text-align: left; }
            td { padding: 10px; border-bottom: 1px solid #f1f5f9; font-size: 13px; text-align: right; }
            .red { color: #dc2626; font-weight: bold; }
            .green { color: #16a34a; font-weight: bold; }
            .bold { font-weight: bold; }
            .summary { margin-top: 15px; font-size: 13px; color: #475569; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1 class="title">${state.company.name} — Daily Stock Reconciliation</h1>
            <p class="subtitle">Store: ${currentBranch?.name} | Date: ${selectedDate} | Generated: ${new Date().toLocaleString()}</p>
          </div>

          <div class="summary">
            Discrepancy Variance: <strong class="${totalVariance < 0 ? 'red' : 'green'}">${totalVariance > 0 ? '+' : ''}${totalVariance} units</strong> 
            (${itemsWithDiscrepancy} item(s) with discrepancy)
          </div>

          <table>
            <thead>
              <tr>
                <th class="text-left">Product</th>
                <th>Opening</th>
                <th>Received</th>
                <th>Sales</th>
                <th>Transfers</th>
                <th>Adjust</th>
                <th>Closing (Sys)</th>
                <th>Physical</th>
                <th>Variance</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map(r => `
                <tr>
                  <td class="text-left"><strong>${r.prod?.name || 'Unknown'}</strong><br><small style="color: #64748b;">${r.prod?.sku}</small></td>
                  <td>${r.openingStock}</td>
                  <td>+${r.receivedOn}</td>
                  <td>-${r.salesOn}</td>
                  <td>${r.transfersOn > 0 ? '+' : ''}${r.transfersOn}</td>
                  <td>${r.adjustmentsOn > 0 ? '+' : ''}${r.adjustmentsOn}</td>
                  <td class="bold">${r.closingStock}</td>
                  <td>${r.physicalCount !== null ? r.physicalCount : '—'}</td>
                  <td class="${r.variance < 0 ? 'red' : r.variance > 0 ? 'green' : 'bold'}">
                    ${r.variance !== null ? (r.variance > 0 ? '+' : '') + r.variance : '—'}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <script>window.onload = () => { window.print(); window.close(); };</script>
        </body>
        </html>
      `;
      w.document.write(content);
      w.document.close();
    } catch (e) {
      console.error(e);
      alert('Failed to generate PDF. Check browser console logs.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Title & Filters */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Stock Movement</h1>
          <p className="text-sm text-slate-500 mt-0.5">Daily reconciliation sheet displaying opening, transactions, closing, counted physical stock, and discrepancy variance</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <input
            type="date"
            value={selectedDate}
            max={new Date().toISOString().split('T')[0]}
            onChange={e => setSelectedDate(e.target.value)}
            className="bg-surface-card border border-white/8 rounded-xl px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-brand"
          />
          <Select value={selectedBranch} onChange={e => setSelectedBranch(e.target.value)} className="w-auto">
            {activeBranches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </Select>
          <Button variant="secondary" onClick={downloadReport}>
            <FileText size={15} /> Download PDF
          </Button>
        </div>
      </div>

      {/* Discrepancy Alert Banner */}
      {itemsWithDiscrepancy > 0 ? (
        <Card className="p-4 border-rag-red/25 bg-rag-red/5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rag-red/10 text-rag-red flex items-center justify-center shrink-0">
              <TrendingDown size={20} />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-200">Discrepancies Detected</div>
              <div className="text-xs text-slate-500 mt-0.5">
                {itemsWithDiscrepancy} item(s) had mismatched stock count on {selectedDate}. Net discrepancy: {totalVariance} units.
              </div>
            </div>
          </div>
          <Badge variant="red">{totalVariance} variance</Badge>
        </Card>
      ) : (
        <Card className="p-4 border-rag-green/25 bg-rag-green/5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rag-green/10 text-rag-green flex items-center justify-center shrink-0">
              <ArrowRight size={20} />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-200">Reconciled</div>
              <div className="text-xs text-slate-500 mt-0.5">
                All physical stock counts match the system calculations for {selectedDate}.
              </div>
            </div>
          </div>
          <Badge variant="green">Healthy</Badge>
        </Card>
      )}

      {/* Stock Reconciliation Table Grid */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[950px]">
            <thead>
              <tr className="bg-surface/50 border-b border-white/7">
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Product</th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 text-right">Opening Stock</th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 text-right">Received (+)</th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 text-right">Sales (-)</th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 text-right">Transfers (+/-)</th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 text-right">Adjustments (+/-)</th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 text-right">System Closing</th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 text-right">Physical Counted</th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 text-right">Variance</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.prod.id} className="border-b border-white/5 hover:bg-white/2 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-slate-200 text-sm">{row.prod.name}</div>
                    <div className="text-[10px] text-slate-600 mt-0.5">{row.prod.sku}</div>
                  </td>
                  <td className="px-5 py-3.5 text-right font-medium text-slate-300">
                    {row.openingStock}
                  </td>
                  <td className="px-5 py-3.5 text-right text-rag-green">
                    {row.receivedOn > 0 ? `+${row.receivedOn}` : '—'}
                  </td>
                  <td className="px-5 py-3.5 text-right text-rag-red">
                    {row.salesOn > 0 ? `-${row.salesOn}` : '—'}
                  </td>
                  <td className={`px-5 py-3.5 text-right ${row.transfersOn > 0 ? 'text-rag-green' : row.transfersOn < 0 ? 'text-rag-red' : 'text-slate-600'}`}>
                    {row.transfersOn > 0 ? `+${row.transfersOn}` : row.transfersOn < 0 ? row.transfersOn : '—'}
                  </td>
                  <td className={`px-5 py-3.5 text-right ${row.adjustmentsOn > 0 ? 'text-rag-green' : row.adjustmentsOn < 0 ? 'text-rag-red' : 'text-slate-600'}`}>
                    {row.adjustmentsOn > 0 ? `+${row.adjustmentsOn}` : row.adjustmentsOn < 0 ? row.adjustmentsOn : '—'}
                  </td>
                  <td className="px-5 py-3.5 text-right font-black text-slate-100">
                    {row.closingStock}
                  </td>
                  <td className="px-5 py-3.5 text-right font-black text-brand">
                    {row.physicalCount !== null ? row.physicalCount : <span className="text-slate-600 font-normal">—</span>}
                  </td>
                  <td className={`px-5 py-3.5 text-right font-black
                    ${row.variance < 0 ? 'text-rag-red' : row.variance > 0 ? 'text-rag-green' : 'text-slate-600'}`}>
                    {row.variance !== null ? (row.variance > 0 ? '+' : '') + row.variance : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
