// src/pages/cashier/GoodsReceiving.jsx
import { useState } from 'react';
import { Plus, Trash2, CheckCircle, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getProduct, fmtDate, fmt, getInventory } from '../../data/helpers';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Modal from '../../components/ui/Modal';
import { Input, Select, FormRow } from '../../components/ui/Input';

function AddItemModal({ open, onClose, onAdd, products, branchId, inventory, initialProdId }) {
  const [prodId, setProdId] = useState(initialProdId || '');
  const [qty, setQty] = useState('');
  const [buyPrice, setBuyPrice] = useState(products.find(p => p.id === initialProdId)?.buyPrice || '');
  const [expiry, setExpiry] = useState('');
  const prod = products.find(p => p.id === prodId);

  const submit = () => {
    if (!prodId || !qty || !expiry) { return; }
    onAdd({ productId: prodId, qty: parseInt(qty), buyPrice: parseFloat(buyPrice) || prod?.buyPrice, expiryDate: expiry });
    setProdId(''); setQty(''); setBuyPrice(''); setExpiry('');
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Add Received Item" size="sm"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={submit} disabled={!prodId || !qty || !expiry}>Add Item</Button></>}
    >
      <div className="space-y-4">
        <Select label="Product *" value={prodId} onChange={e => { setProdId(e.target.value); setBuyPrice(products.find(p=>p.id===e.target.value)?.buyPrice || ''); }}>
          <option value="">— Select product —</option>
          {products.map(p => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}
        </Select>
        <FormRow>
          <Input label="Quantity *" type="number" min={1} value={qty} onChange={e => setQty(e.target.value)} />
          <Input label="Buy Price (KSh)" type="number" step="0.01" value={buyPrice} onChange={e => setBuyPrice(e.target.value)} placeholder={prod?.buyPrice} />
        </FormRow>
        <Input label="Expiry Date *" type="date" value={expiry} onChange={e => setExpiry(e.target.value)} min={new Date().toISOString().split('T')[0]} />
        {prod && qty && buyPrice && (
          <div className="flex justify-between text-sm bg-surface-input rounded-xl p-3">
            <span className="text-slate-400">Batch Cost</span>
            <span className="font-bold text-brand">{fmt(parseFloat(qty) * parseFloat(buyPrice))}</span>
          </div>
        )}
      </div>
    </Modal>
  );
}

export default function GoodsReceiving() {
  const { state, dispatch, logAudit, showToast } = useApp();
  const { session, products, suppliers, branches, inventory } = state;
  const branchId = session?.branchId || branches.filter(b => b.active)[0]?.id;
  const isAdmin = session?.role === 'Admin';

  const defaultSupplierId = suppliers[0]?.id || '';
  const [supplierId, setSupplierId] = useState(isAdmin ? '' : defaultSupplierId);
  const [selectedBranch, setSelectedBranch] = useState(branchId);
  const [items, setItems] = useState([]);
  const [modal, setModal] = useState({ open: false, key: Date.now(), initialProdId: '' });

  const addItem = (item) => {
    setItems(prev => {
      const ex = prev.find(i => i.productId === item.productId);
      if (ex) return prev.map(i => i.productId === item.productId ? { ...i, qty: i.qty + item.qty } : i);
      return [...prev, item];
    });
  };

  const handleScanInput = (e) => {
    if (e.key === 'Enter') {
      const val = e.target.value.trim();
      if (!val) return;
      const prod = products.find(p => p.sku.toLowerCase() === val.toLowerCase() || p.barcode === val);
      if (prod) {
        setModal({ open: true, key: Date.now(), initialProdId: prod.id });
        e.target.value = '';
      } else {
        showToast('Product not found: ' + val, 'warning');
      }
    }
  };

  const confirm = () => {
    const finalSupplierId = isAdmin ? supplierId : defaultSupplierId;
    if (!finalSupplierId) { showToast('Add a supplier before recording goods received', 'error'); return; }
    if (items.length === 0) { showToast('Add at least one item', 'error'); return; }

    const entry = { id: 'gr_' + Date.now(), branchId: selectedBranch, supplierId: finalSupplierId, receivedBy: session.employeeId, items: [...items], createdAt: new Date().toISOString() };
    dispatch({ type: 'ADD_RECEIVING', payload: entry });

    for (const item of items) {
      const inv = getInventory(inventory, selectedBranch, item.productId);
      dispatch({ type: 'UPDATE_INVENTORY', payload: {
        branchId: selectedBranch,
        productId: item.productId,
        qty: inv.qty + item.qty,
        batches: [...inv.batches, { qty: item.qty, expiryDate: item.expiryDate }],
      }});
    }

    const sup = suppliers.find(s => s.id === finalSupplierId);
    logAudit('GOODS_RECEIVE', `Received from ${sup?.name || 'Supplier'}: ${items.map(i => `${i.qty}× ${getProduct(i.productId, products)?.name}`).join(', ')}`, selectedBranch);
    showToast('Goods received and inventory updated', 'success');
    setItems([]);
    if (isAdmin) setSupplierId('');
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div><h1 className="text-2xl font-bold text-slate-100">Goods Receiving</h1><p className="text-sm text-slate-500 mt-0.5">Record incoming stock with expiry dates</p></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Setup */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="p-5">
            <h3 className="text-sm font-bold text-slate-300 mb-4">1. Branch {isAdmin && '& Supplier'}</h3>
            <div className="space-y-4">
              {isAdmin && (
                <Select label="Supplier *" value={supplierId} onChange={e => setSupplierId(e.target.value)}>
                  <option value="">— Select supplier —</option>
                  {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
              )}
              {isAdmin && (
                <Select label="Branch *" value={selectedBranch} onChange={e => setSelectedBranch(e.target.value)}>
                  {branches.filter(b => b.active).map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </Select>
              )}
              {!isAdmin && (
                <div className="text-sm text-slate-400">
                  📍 Receiving stock at: <strong className="text-brand">{branches.find(b => b.id === selectedBranch)?.name}</strong>
                </div>
              )}
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
              <h3 className="text-sm font-bold text-slate-300">2. Items Received</h3>
              <div className="flex gap-2 w-full sm:w-auto">
                <Button size="sm" variant="secondary" onClick={() => setModal({ open: true, key: Date.now(), initialProdId: '' })}><Plus size={14} /> Add Manually</Button>
              </div>
            </div>

            {/* Barcode scanner input */}
            <div className="relative mb-4">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                placeholder="📟 Scan barcode or manually type SKU/barcode to receive..."
                onKeyDown={handleScanInput}
                className="w-full pl-9 pr-3 py-2 bg-surface-input border border-white/8 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
              />
            </div>

            {items.length === 0 ? (
              <div className="flex flex-col items-center py-10 text-center">
                <div className="text-4xl opacity-20 mb-2">📦</div>
                <p className="text-slate-600 text-sm">Scan barcode or click Add Manually to receive items</p>
              </div>
            ) : (
              <div className="space-y-2">
                {items.map((item, i) => {
                  const prod = getProduct(item.productId, products);
                  return (
                    <div key={i} className="flex items-center gap-3 bg-surface-input border border-white/7 rounded-xl p-3">
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm text-slate-200 truncate">{prod?.name}</div>
                        <div className="text-xs text-slate-500">Qty: {item.qty} · Buy: {fmt(item.buyPrice)} · Exp: {fmtDate(item.expiryDate)}</div>
                      </div>
                      <button onClick={() => setItems(prev => prev.filter((_, idx) => idx !== i))}
                        className="text-slate-600 hover:text-rag-red transition-colors">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Right: Summary */}
        <Card className="p-5 self-start sticky top-6">
          <h3 className="text-sm font-bold text-slate-300 mb-4">3. Confirm Receipt</h3>
          {items.length === 0 ? (
            <p className="text-sm text-slate-600">Add items to see summary</p>
          ) : (
            <div className="space-y-2 mb-4">
              <div className="text-xs text-slate-500 mb-3">{items.length} product type(s) · {items.reduce((s, i) => s + i.qty, 0)} total units</div>
              {items.map((item, i) => {
                const prod = getProduct(item.productId, products);
                return (
                  <div key={i} className="flex justify-between text-sm">
                    <span className="text-slate-400 truncate">{prod?.name}</span>
                    <span className="font-semibold text-slate-200 ml-3">{item.qty} units</span>
                  </div>
                );
              })}
              <div className="border-t border-white/7 pt-2 mt-2 flex justify-between text-sm">
                <span className="text-slate-400">Total Cost</span>
                <span className="font-bold text-brand">{fmt(items.reduce((s, i) => s + i.qty * i.buyPrice, 0))}</span>
              </div>
            </div>
          )}
          {suppliers.length === 0 && (
            <p className="text-xs text-rag-amber mb-3">
              No suppliers configured. Ask an admin to add a supplier before recording this receipt.
            </p>
          )}
          <Button variant="primary" className="w-full" disabled={items.length === 0 || !(isAdmin ? supplierId : defaultSupplierId)} onClick={confirm}>
            <CheckCircle size={16} /> Confirm Receiving
          </Button>
        </Card>
      </div>

      <AddItemModal
        key={modal.key}
        open={modal.open}
        onClose={() => setModal(prev => ({ ...prev, open: false }))}
        onAdd={addItem}
        products={products}
        branchId={selectedBranch}
        inventory={inventory}
        initialProdId={modal.initialProdId}
      />
    </div>
  );
}
