// src/pages/cashier/Stocktake.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { getInventory, getBranch, fmtDate } from '../../data/helpers';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';

export default function Stocktake() {
  const { state, dispatch, logAudit, showToast } = useApp();
  const { session, products, inventory, branches, stocktakes } = state;
  const navigate = useNavigate();

  const branchId = session?.branchId || branches.filter(b => b.active)[0]?.id;
  const branch = getBranch(branchId, branches);
  const today = new Date().toISOString().split('T')[0];

  const isAdmin = session?.role === 'Admin';

  // Check if a stocktake was already submitted for this branch today
  const hasSubmittedToday = stocktakes.some(stk => {
    return stk.branchId === branchId && stk.createdAt.split('T')[0] === today;
  });

  const [counts, setCounts] = useState(() => {
    const init = {};
    for (const p of products) {
      // Default counts to empty string to encourage cashier blind inputting
      init[p.id] = '';
    }
    return init;
  });

  const setCount = (prodId, val) => setCounts(prev => ({ ...prev, [prodId]: val }));

  const submit = () => {
    // Validate that cashier has input something for each product
    const unentered = products.filter(p => counts[p.id] === '');
    if (unentered.length > 0) {
      showToast(`Please enter count for all items (${unentered.length} remaining)`, 'warning');
      return;
    }

    const finalCounts = {};
    for (const p of products) {
      finalCounts[p.id] = parseInt(counts[p.id]) || 0;
    }

    const entry = {
      id: 'stk_' + Date.now(),
      branchId,
      submittedBy: session.employeeId,
      createdAt: new Date().toISOString(),
      counts: finalCounts
    };

    dispatch({ type: 'ADD_STOCKTAKE', payload: entry });
    logAudit('STOCKTAKE', `Stocktake submitted for ${branch?.name}`, branchId);
    showToast('Stocktake submitted successfully', 'success');
    navigate('/cashier/inventory');
  };

  // 1. If user is Admin, direct them to Variance Report
  if (isAdmin) {
    return (
      <div className="max-w-xl mx-auto text-center py-16 bg-surface-card border border-white/7 rounded-2xl p-8 mt-10">
        <div className="text-5xl mb-4">📊</div>
        <h2 className="text-xl font-bold text-slate-200 mb-2">Roster & Stocktake View</h2>
        <p className="text-slate-500 text-sm mb-6 leading-relaxed">
          Admins are not required to submit stocktakes — they just view them for branches. Please use the Variance Report tab to check daily counts and discrepancies.
        </p>
        <Button variant="primary" onClick={() => navigate('/admin/variance')}>
          📋 Open Variance Report
        </Button>
      </div>
    );
  }

  // 2. If Cashier has already submitted today, prevent submission
  if (hasSubmittedToday) {
    return (
      <div className="max-w-xl mx-auto text-center py-16 bg-surface-card border border-white/7 rounded-2xl p-8 mt-10">
        <div className="text-5xl mb-4">⚠️</div>
        <h2 className="text-xl font-bold text-slate-200 mb-2">Stocktake Already Submitted</h2>
        <p className="text-slate-500 text-sm mb-6 leading-relaxed">
          A physical stocktake has already been completed for <strong className="text-brand">{branch?.name}</strong> today ({fmtDate(today)}). Stocktakes can only be submitted once per day.
        </p>
        <Button variant="secondary" onClick={() => navigate('/cashier/inventory')}>
          📋 Return to Inventory
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Blind Stocktake</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Physical stock count for <strong className="text-brand">{branch?.name}</strong> — {fmtDate(today)}
          </p>
        </div>
        <Button variant="primary" onClick={submit}>📊 Submit Stocktake</Button>
      </div>

      <Card>
        <div className="px-5 py-4 border-b border-white/7 text-xs text-slate-500">
          💡 <strong>Audit Control:</strong> Enter the exact physical quantity counted on shelves. Expected values are hidden for verification integrity.
        </div>
        <table className="w-full">
          <thead>
            <tr className="bg-surface/50 border-b border-white/7">
              <th className="text-left px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500">Product</th>
              <th className="text-center px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500 w-[250px]">Physical Count Input</th>
            </tr>
          </thead>
          <tbody>
            {products.map(prod => {
              const val = counts[prod.id];
              return (
                <tr key={prod.id} className="border-t border-white/5 surface-row-hover transition-colors">
                  <td className="px-5 py-4">
                    <div className="font-semibold text-sm text-slate-200">{prod.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{prod.sku}</div>
                  </td>
                  <td className="px-5 py-4 text-center">
                    <input
                      type="number"
                      min={0}
                      value={val}
                      placeholder="Enter count"
                      onChange={e => setCount(prod.id, e.target.value)}
                      className="w-40 text-center bg-surface-input border border-white/10 focus:border-brand rounded-xl px-3 py-2 text-sm font-bold text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand/20 transition-all"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="flex justify-end p-5 border-t border-white/7">
          <Button variant="primary" onClick={submit}>📊 Submit Stocktake</Button>
        </div>
      </Card>
    </div>
  );
}
