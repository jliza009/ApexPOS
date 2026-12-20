// src/pages/cashier/Inventory.jsx
import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { getInventory, getRAGStatus, getCategory, fmtDaysLeft, fmt } from '../../data/helpers';
import { RAGBadge } from '../../components/ui/RAGDot';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { Select } from '../../components/ui/Input';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import { Layers, AlertTriangle, Search } from 'lucide-react';

// ── Adjust Modal ──────────────────────────────────────────
function AdjustModal({ open, onClose, product, branchId }) {
  const { state, dispatch, logAudit, showToast } = useApp();
  const [type, setType] = useState('add');
  const [qty, setQty] = useState('');
  const [reasonPreset, setReasonPreset] = useState('');
  const [reasonCustom, setReasonCustom] = useState('');

  const inv = getInventory(state.inventory, branchId, product?.id);
  const reason = reasonCustom || reasonPreset;

  const submit = () => {
    try {
      if (!reason) { showToast('Reason is required', 'error'); return; }
      const n = parseInt(qty) || 0;
      let change = type === 'add' ? n : type === 'remove' ? -n : n - inv.qty;
      const newQty = Math.max(0, inv.qty + change);

      dispatch({
        type: 'UPDATE_INVENTORY',
        payload: { branchId, productId: product.id, qty: newQty, batches: inv.batches }
      });
      dispatch({
        type: 'ADD_ADJUSTMENT',
        payload: { id: 'adj_' + Date.now(), branchId, productId: product.id, qtyChange: change, reason, userId: state.session?.employeeId || 'unknown', createdAt: new Date().toISOString() }
      });
      logAudit('ADJUSTMENT', `Manual adjustment: ${product.name} ${change > 0 ? '+' : ''}${change} units — ${reason}`, branchId);
      showToast(`Stock adjusted: ${product.name} → ${newQty} units`, 'success');
      onClose();
    } catch (err) {
      console.error(err);
      showToast('Adjustment failed: ' + err.message, 'error');
    }
  };

  if (!product) return null;

  return (
    <Modal open={open} onClose={onClose} title={`Adjust: ${product.name}`} size="sm"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={submit}>Apply</Button></>}
    >
      <div className="space-y-4">
        <div className="flex justify-between bg-surface-input rounded-xl p-4">
          <span className="text-slate-400">Current Stock</span>
          <span className="text-2xl font-black">{inv.qty}</span>
        </div>
        <Select label="Adjustment Type" value={type} onChange={e => setType(e.target.value)}>
          <option value="add">Add Stock (+)</option>
          <option value="remove">Remove Stock (−)</option>
          <option value="set">Set to Exact Count</option>
        </Select>
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1.5">Quantity</label>
          <input type="number" min={0} value={qty} onChange={e => setQty(e.target.value)}
            className="w-full bg-surface-input border border-white/8 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20" />
        </div>
        <Select label="Reason" value={reasonPreset} onChange={e => { setReasonPreset(e.target.value); setReasonCustom(''); }}>
          <option value="">— Select reason —</option>
          <option value="Damaged goods">Damaged goods</option>
          <option value="Stocktake correction">Stocktake correction</option>
          <option value="Write-off (expired)">Write-off (expired)</option>
          <option value="Theft/shrinkage">Theft/shrinkage</option>
          <option value="Manual count correction">Manual count correction</option>
          <option value="Other">Other</option>
        </Select>
        <input type="text" placeholder="Or type custom reason…" value={reasonCustom}
          onChange={e => { setReasonCustom(e.target.value); setReasonPreset(''); }}
          className="w-full bg-surface-input border border-white/8 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-brand" />
      </div>
    </Modal>
  );
}

export default function Inventory() {
  const { state } = useApp();
  const { session, inventory, products, categories, branches } = state;
  const isAdmin = session?.role === 'Admin';

  const [selectedBranch, setSelectedBranch] = useState(session?.branchId || branches.filter(b => b.active)[0]?.id);
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [filter, setFilter] = useState('');
  const [activeTab, setActiveTab] = useState('all'); // 'all' or 'expiring'

  // Filter items matching active side-tab selection
  const filtered = products.filter(p => {
    const matchSearch = !filter || p.name.toLowerCase().includes(filter.toLowerCase()) || p.sku.toLowerCase().includes(filter.toLowerCase());
    if (!matchSearch) return false;

    if (activeTab === 'expiring') {
      const inv = getInventory(inventory, selectedBranch, p.id);
      return inv.batches.some(b => {
        if (!b.expiryDate) return false;
        const daysLeft = Math.floor((new Date(b.expiryDate) - new Date()) / 86400000);
        return daysLeft <= state.company.expiryWarningDays;
      });
    }
    return true;
  });

  // Sort: Qty === 0 items ranked at the bottom
  const sorted = [...filtered].sort((a, b) => {
    const qtyA = getInventory(inventory, selectedBranch, a.id).qty;
    const qtyB = getInventory(inventory, selectedBranch, b.id).qty;
    if (qtyA === 0 && qtyB > 0) return 1;
    if (qtyB === 0 && qtyA > 0) return -1;
    return 0;
  });

  // Branch statistics for expiring items
  const expiringCount = products.reduce((count, prod) => {
    const inv = getInventory(inventory, selectedBranch, prod.id);
    const hasExpiring = inv.batches.some(b => {
      if (!b.expiryDate) return false;
      const daysLeft = Math.floor((new Date(b.expiryDate) - new Date()) / 86400000);
      return daysLeft <= state.company.expiryWarningDays;
    });
    return count + (hasExpiring ? 1 : 0);
  }, 0);

  return (
    <div className="space-y-6">
      {/* Page Subtitle & Branch Filter */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <p className="text-sm text-slate-500">Stock levels, expiry tracking, and adjustments across branches</p>
        </div>
        {isAdmin && (
          <Select value={selectedBranch} onChange={e => setSelectedBranch(e.target.value)} className="w-auto min-w-[180px]">
            {branches.filter(b => b.active).map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </Select>
        )}
      </div>

      {/* Filter Tabs + Search grouped on one clean row */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200
              ${activeTab === 'all'
                ? 'segment-active'
                : 'bg-surface-card border border-white/7 text-slate-400 shadow-button-sm hover:text-slate-100 hover:bg-surface-hover'}`}
          >
            <Layers size={15} />
            <span>All Items</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('expiring')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200
              ${activeTab === 'expiring'
                ? 'bg-accent accent-foreground shadow-button'
                : 'bg-surface-card border border-white/7 text-slate-400 shadow-button-sm hover:text-slate-100 hover:bg-surface-hover'}`}
          >
            <AlertTriangle size={15} />
            <span>Expired & Expiring</span>
            {expiringCount > 0 && (
              <span className="bg-rag-red text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full ml-1">
                {expiringCount}
              </span>
            )}
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search products by name or SKU…"
            value={filter}
            onChange={e => setFilter(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-surface-card border border-white/7 rounded-full text-sm text-slate-100 placeholder-slate-500 shadow-button-sm focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition-all"
          />
        </div>
      </div>

      <div className="space-y-4">
        {expiringCount > 0 && activeTab === 'all' && (
          <div className="bg-rag-amber-bg border border-rag-amber/20 rounded-2xl px-5 py-3.5 text-sm text-rag-amber flex items-center justify-between shadow-button-sm">
            <span><strong>Expiry Alert:</strong> {expiringCount} item(s) have expired or expire within {state.company.expiryWarningDays} days.</span>
            <button type="button" onClick={() => setActiveTab('expiring')} className="text-xs font-bold underline hover:no-underline ml-4 shrink-0">View Expiring</button>
          </div>
        )}

        {/* Table List Layout ("in a line instead of cards/tabs") */}
        <Card className="overflow-hidden">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-surface/50 border-b border-white/7">
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Product</th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">SKU</th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Category</th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Status</th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">Expiry</th>
                <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 text-right">Stock</th>
                {isAdmin && <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 text-center">Action</th>}
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 7 : 6} className="px-5 py-12 text-center text-sm text-slate-600">
                    No matching products found
                  </td>
                </tr>
              ) : (
                sorted.map(prod => {
                  const inv = getInventory(inventory, selectedBranch, prod.id);
                  const rag = getRAGStatus(inventory, selectedBranch, prod.id, products, state.company.expiryWarningDays);
                  const cat = getCategory(prod.category, categories);
                  const nearestExpiry = inv.batches.filter(b => b.expiryDate).sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate))[0];
                  const dLeft = nearestExpiry ? Math.floor((new Date(nearestExpiry.expiryDate) - new Date()) / 86400000) : null;

                  const rowBg = inv.qty === 0
                    ? 'bg-rag-red-bg/50 surface-row-hover'
                    : 'surface-row-hover';

                  return (
                    <tr key={prod.id} className={`border-b border-white/5 transition-colors ${rowBg}`}>
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-200 text-sm">{prod.name}</div>
                        {inv.qty === 0 && <div className="text-[10px] text-rag-red font-bold uppercase tracking-wider mt-0.5">Out of Stock</div>}
                      </td>
                      <td className="px-5 py-3.5 text-slate-500 font-mono text-xs">{prod.sku}</td>
                      <td className="px-5 py-3.5 text-sm text-slate-400">{cat?.name}</td>
                      <td className="px-5 py-3.5">
                        <RAGBadge status={rag.stock} label={rag.stock.charAt(0).toUpperCase() + rag.stock.slice(1)} />
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        {nearestExpiry ? (
                          <span className={`font-semibold ${dLeft < 0 ? 'text-rag-red' : dLeft <= state.company.expiryWarningDays ? 'text-rag-amber' : 'text-slate-400'}`}>
                            ⏰ {fmtDaysLeft(nearestExpiry.expiryDate)}
                          </span>
                        ) : (
                          <span className="text-slate-600">—</span>
                        )}
                      </td>
                      <td className={`px-5 py-3.5 text-right font-black text-base ${inv.qty === 0 ? 'text-rag-red' : rag.stock === 'amber' ? 'text-rag-amber' : 'text-slate-200'}`}>
                        {inv.qty}
                        <span className="text-[10px] font-normal text-slate-600 block mt-0.5">min {prod.lowStockThreshold}</span>
                      </td>
                      {isAdmin && (
                        <td className="px-5 py-3.5 text-center">
                          <Button size="xs" variant="secondary" onClick={() => setAdjustTarget(prod)}>
                            Adjust
                          </Button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </Card>
      </div>

      <AdjustModal open={!!adjustTarget} onClose={() => setAdjustTarget(null)} product={adjustTarget} branchId={selectedBranch} />
    </div>
  );
}
