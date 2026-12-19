// src/pages/cashier/Checkout.jsx
import { useState, useCallback, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { getProduct, getInventory, getCategory, getRAGStatus, computeSaleTotals, nextTxnRef, fmt, fmtDaysLeft, fmtDateTime, getEmployee, getBranch, initials } from '../../data/helpers';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import { Input, Select } from '../../components/ui/Input';
import { Search, Trash2, Plus, Minus, Printer } from 'lucide-react';
import { useBarcodeScanner } from '../../hooks/useBarcodeScanner';
import { findProductByScan } from '../../hooks/barcode';

// ── Cart Panel ────────────────────────────────────────────
function CartPanel({ cart, setCart, branchId, products, inventory, onPay }) {
  const updateQty = (productId, delta) => {
    const inv = getInventory(inventory, branchId, productId);
    setCart(prev => prev.map(i => i.productId === productId
      ? { ...i, qty: Math.max(1, Math.min(i.qty + delta, inv.qty || 999)) }
      : i
    ).filter(i => i.qty > 0));
  };
  const setDiscount = (productId, val) => {
    setCart(prev => prev.map(i => i.productId === productId ? { ...i, discount: Math.min(100, Math.max(0, parseFloat(val) || 0)) } : i));
  };
  const remove = (productId) => setCart(prev => prev.filter(i => i.productId !== productId));

  const totals = computeSaleTotals(cart, products);

  return (
    <div className="flex flex-col bg-surface-card border border-white/7 rounded-2xl h-full">
      {/* Cart Header */}
      <div className="px-5 py-4 border-b border-white/7 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-100">🛒 Current Sale</span>
          {cart.length > 0 && <Badge variant="brand">{cart.reduce((s, i) => s + i.qty, 0)} items</Badge>}
        </div>
        {cart.length > 0 && (
          <Button size="xs" variant="ghost" onClick={() => setCart([])}><Trash2 size={12} /> Clear</Button>
        )}
      </div>

      {/* Cart Items */}
      <div className="flex-1 overflow-y-auto">
        {cart.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full py-16 text-center">
            <div className="text-5xl mb-3 opacity-20">🛒</div>
            <p className="text-slate-600 text-sm">Scan a product or click to add</p>
          </div>
        ) : (
          <div className="p-3 space-y-2">
            {cart.map(item => {
              const prod = getProduct(item.productId, products);
              const lineTotal = prod.sellPrice * item.qty * (1 - (item.discount || 0) / 100);
              const inv = getInventory(inventory, branchId, item.productId);
              const isExpired = inv.batches.some(b => b.expiryDate && new Date(b.expiryDate) < new Date());
              return (
                <div key={item.productId} className="bg-surface-input border border-white/7 rounded-xl p-3">
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-sm text-slate-100 truncate">{prod?.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{fmt(prod?.sellPrice)} each</div>
                      {isExpired && <div className="text-[10px] text-rag-red mt-0.5">⚠️ Expired batch</div>}
                    </div>
                    <button onClick={() => remove(item.productId)} className="text-slate-600 hover:text-rag-red transition-colors mt-0.5 shrink-0">
                      <Trash2 size={13} />
                    </button>
                  </div>
                  <div className="flex items-center justify-between mt-2 gap-3">
                    {/* Qty stepper */}
                    <div className="flex items-center gap-1.5 bg-surface-card rounded-lg border border-white/8 p-0.5">
                      <button onClick={() => updateQty(item.productId, -1)} className="w-7 h-7 flex items-center justify-center rounded-md text-slate-400 hover:text-slate-100 hover:bg-brand/15 transition-all">
                        <Minus size={12} />
                      </button>
                      <span className="w-7 text-center text-sm font-bold">{item.qty}</span>
                      <button onClick={() => updateQty(item.productId, 1)} className="w-7 h-7 flex items-center justify-center rounded-md text-slate-400 hover:text-slate-100 hover:bg-brand/15 transition-all">
                        <Plus size={12} />
                      </button>
                    </div>
                    {/* Discount % */}
                    <div className="flex items-center gap-1.5">
                      <input type="number" min={0} max={100} value={item.discount || 0}
                        onChange={e => setDiscount(item.productId, e.target.value)}
                        className="w-14 text-center bg-surface-card border border-white/8 rounded-lg px-1.5 py-1 text-xs text-brand focus:outline-none focus:border-brand"
                        placeholder="0"
                      />
                      <span className="text-xs text-slate-600">% off</span>
                    </div>
                    <div className="font-bold text-sm text-brand">{fmt(lineTotal)}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Totals + Pay */}
      <div className="border-t border-white/7 shrink-0">
        {cart.length > 0 && (
          <div className="px-5 pt-4 space-y-1.5">
            <div className="flex justify-between text-sm text-slate-400"><span>Subtotal</span><span>{fmt(totals.subtotal)}</span></div>
            {totals.totalDiscount > 0 && (
              <div className="flex justify-between text-sm text-rag-amber"><span>Discount</span><span>−{fmt(totals.totalDiscount)}</span></div>
            )}
            <div className="flex justify-between text-base font-bold text-slate-100 pt-1 border-t border-white/7 mt-1">
              <span>Total</span><span className="text-brand">{fmt(totals.grandTotal)}</span>
            </div>
          </div>
        )}
        <div className="p-4">
          <Button variant="primary" size="lg" className="w-full" disabled={cart.length === 0} onClick={onPay}>
            {cart.length === 0 ? 'Add items to checkout' : `Process Payment — ${fmt(totals.grandTotal)}`}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Payment Modal ─────────────────────────────────────────
function PaymentModal({ open, onClose, cart, products, onComplete }) {
  const totals = computeSaleTotals(cart, products);
  const [method, setMethod] = useState('');
  const [tendered, setTendered] = useState('');
  const change = Math.max(0, parseFloat(tendered) - totals.grandTotal);

  return (
    <Modal open={open} onClose={onClose} title="💳 Process Payment" size="sm"
      footer={<>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button variant="primary" disabled={!method} onClick={() => { if (!method) return; onComplete(method, parseFloat(tendered)); }}>
          Complete Sale →
        </Button>
      </>}
    >
      <div className="space-y-4">
        <div className="flex gap-2 justify-between bg-surface-input rounded-xl p-4">
          <div className="text-slate-400 text-sm">Total Due</div>
          <div className="text-2xl font-black text-brand">{fmt(totals.grandTotal)}</div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-400 mb-2">Payment Method *</label>
          <div className="grid grid-cols-3 gap-2">
            {['Cash', 'Card', 'M-Pesa'].map(m => (
              <button key={m} onClick={() => setMethod(m)}
                className={`py-3 rounded-xl text-sm font-semibold border transition-all duration-150
                  ${method === m ? 'bg-brand text-gray-900 border-brand' : 'bg-surface-input border-white/10 text-slate-300 hover:border-brand/40'}`}>
                {m === 'Cash' ? '💵' : m === 'Card' ? '💳' : '📱'} {m}
              </button>
            ))}
          </div>
        </div>

        {method === 'Cash' && (
          <div className="space-y-3">
            <Input label="Amount Tendered (KSh)" type="number" step="0.01" value={tendered}
              onChange={e => setTendered(e.target.value)} placeholder="0.00" />
            {tendered && (
              <div className="flex justify-between items-center bg-rag-green/10 border border-rag-green/25 rounded-xl px-4 py-3">
                <span className="text-sm text-slate-400">Change Due</span>
                <span className="text-lg font-black text-rag-green">{fmt(change)}</span>
              </div>
            )}
          </div>
        )}
        {method === 'M-Pesa' && (
          <div className="bg-surface-input rounded-xl p-4 text-sm text-slate-400">
            📱 Ask customer to send <strong className="text-brand">{fmt(totals.grandTotal)}</strong> to the business M-Pesa number, then confirm receipt below.
          </div>
        )}
      </div>
    </Modal>
  );
}

// ── Receipt Modal ─────────────────────────────────────────
function ReceiptModal({ open, onClose, sale, products, employees, branches, company }) {
  if (!sale) return null;
  const { items, paymentMethod, ref, createdAt, cashierId, branchId, tendered } = sale;
  const totals = computeSaleTotals(items, products);
  const cashier = getEmployee(cashierId, employees);
  const branch = getBranch(branchId, branches);
  const change = Math.max(0, (tendered || 0) - totals.grandTotal);

  const print = () => {
    const w = window.open('', '_blank', 'width=400,height=640');
    const content = document.getElementById('receipt-content').innerHTML;
    w.document.write(`<!DOCTYPE html><html><head><title>Receipt</title>
      <style>body{font-family:'Courier New',monospace;font-size:13px;padding:20px;background:#fff;color:#000}
      .row{display:flex;justify-content:space-between;margin-bottom:4px}
      .bold{font-weight:700}.big{font-size:16px}.center{text-align:center}
      .receipt-logo{width:56px;height:56px;object-fit:contain;display:block;margin:0 auto 8px}
      hr{border:none;border-top:1px dashed #ccc;margin:10px 0}</style></head>
      <body>${content}<script>window.onload=()=>{window.print();window.close()}<\/script></body></html>`);
    w.document.close();
  };

  return (
    <Modal open={open} onClose={onClose} title="🧾 Sale Complete" size="sm"
      footer={<>
        <Button variant="secondary" onClick={onClose}>Close</Button>
        <Button variant="primary" onClick={print}><Printer size={15} /> Print Receipt</Button>
      </>}
    >
      <div id="receipt-content" className="font-mono text-xs bg-white text-gray-900 p-5 rounded-xl">
        <div className="text-center mb-3">
          {company?.logo && (
            <img src={company.logo} alt="Branding Logo" className="receipt-logo w-14 h-14 object-contain mx-auto mb-2" />
          )}
          <div className="font-black text-xl">{company?.name || 'ApexPOS'}</div>
          <div className="text-sm">{branch?.name}</div>
          <div className="text-gray-500">{fmtDateTime(createdAt)}</div>
          <div className="text-gray-500">Cashier: {cashier?.name}</div>
        </div>
        <hr className="border-dashed border-gray-400 my-2" />
        {items.map((item, i) => {
          const prod = getProduct(item.productId, products);
          const lineTotal = prod.sellPrice * item.qty * (1 - (item.discount || 0) / 100);
          return (
            <div key={i} className="mb-2">
              <div className="flex justify-between font-medium">{prod?.name.substring(0, 24)}<span>{fmt(lineTotal)}</span></div>
              <div className="text-gray-500">{item.qty}×{fmt(prod?.sellPrice)}{item.discount ? ` (-${item.discount}%)` : ''}</div>
            </div>
          );
        })}
        <hr className="border-dashed border-gray-400 my-2" />
        <div className="flex justify-between"><span>Subtotal</span><span>{fmt(totals.subtotal)}</span></div>
        {totals.totalDiscount > 0 && <div className="flex justify-between"><span>Discount</span><span>-{fmt(totals.totalDiscount)}</span></div>}
        <div className="flex justify-between font-black text-base mt-1"><span>TOTAL</span><span>{fmt(totals.grandTotal)}</span></div>
        <div className="flex justify-between"><span>Payment</span><span>{paymentMethod}</span></div>
        {paymentMethod === 'Cash' && tendered > 0 && <>
          <div className="flex justify-between"><span>Tendered</span><span>{fmt(tendered)}</span></div>
          <div className="flex justify-between"><span>Change</span><span>{fmt(change)}</span></div>
        </>}
        <hr className="border-dashed border-gray-400 my-2" />
        <div className="text-center text-gray-500">Ref: {ref}</div>
        <div className="text-center font-bold mt-1">Thank you for shopping!</div>
      </div>
    </Modal>
  );
}

// ── Main Checkout Page ────────────────────────────────────
export default function Checkout() {
  const { state, dispatch, logAudit, showToast } = useApp();
  const { session, products, categories, inventory, sales, isOnline, apiConnected, company, branches } = state;
  const activeBranches = branches.filter(branch => branch.active);

  const [cart, setCart] = useState([]);
  const [selectedBranchId, setSelectedBranchId] = useState('');
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [payOpen, setPayOpen] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const scanRef = useRef(null);
  const branchId = session?.role === 'Admin'
    ? activeBranches.some(branch => branch.id === selectedBranchId)
      ? selectedBranchId
      : activeBranches[0]?.id
    : session?.branchId;

  const selectCheckoutBranch = (nextBranchId) => {
    if (cart.length > 0 && !window.confirm('Changing branches will clear the current cart. Continue?')) return;
    setCart([]);
    setSelectedBranchId(nextBranchId);
  };

  const addToCart = useCallback((productId) => {
    const prod = getProduct(productId, products);
    if (!prod) return;
    const inv = getInventory(inventory, branchId, productId);
    setCart(prev => {
      const existing = prev.find(i => i.productId === productId);
      if (existing) {
        if (existing.qty >= inv.qty) { showToast('Not enough stock', 'warning'); return prev; }
        return prev.map(i => i.productId === productId ? { ...i, qty: i.qty + 1 } : i);
      } else {
        if (inv.qty === 0) { showToast(`${prod.name} is out of stock`, 'warning'); return prev; }
        return [...prev, { productId, qty: 1, discount: 0 }];
      }
    });
  }, [products, inventory, branchId, showToast]);

  const scanProduct = useCallback((code) => {
    const prod = findProductByScan(products, code);
    if (prod) {
      addToCart(prod.id);
      showToast(`Scanned: ${prod.name}`, 'info', 1500);
      setQuery('');
      if (scanRef.current) scanRef.current.value = '';
    } else {
      showToast('Product not found: ' + code, 'warning');
    }
  }, [products, addToCart, showToast]);

  useBarcodeScanner(scanProduct, !payOpen && !receipt);

  const handleScanInput = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      scanProduct(e.target.value);
    }
  };

  const handlePay = (method, tendered) => {
    const totals = computeSaleTotals(cart, products);
    const txnRef = nextTxnRef(sales);
    const now = new Date().toISOString();
    const sale = { id: 'txn_' + Date.now(), ref: txnRef, branchId, cashierId: session.employeeId, items: [...cart], paymentMethod: method, tendered, status: 'Completed', voidReason: null, voidedBy: null, createdAt: now };

    if (!apiConnected || !isOnline) {
      showToast('Sales require an active connection to the server', 'error');
      return;
    }

    dispatch({ type: 'ADD_SALE', payload: sale });
    dispatch({ type: 'DEDUCT_INVENTORY', payload: { items: cart.map(i => ({ branchId, productId: i.productId, qty: i.qty })) } });
    logAudit('SALE', `Sale ${txnRef} — ${fmt(totals.grandTotal)} (${method})`, branchId);
    setReceipt(sale);
    showToast(`Sale complete! ${txnRef}`, 'success');

    setCart([]);
    setPayOpen(false);
  };

  const filteredProducts = products.filter(p => {
    const matchQ = !query || p.name.toLowerCase().includes(query.toLowerCase()) || p.sku.toLowerCase().includes(query.toLowerCase()) || (p.barcode && String(p.barcode).toLowerCase().includes(query.toLowerCase()));
    const matchC = !catFilter || p.category === catFilter;
    return matchQ && matchC;
  });

  return (
    <div className="h-[calc(100vh-5rem)] flex gap-4">
      {/* Product Panel */}
      <div className="flex-1 flex flex-col bg-surface-card border border-white/7 rounded-2xl overflow-hidden">
        {session?.role === 'Admin' && (
          <div className="flex items-center justify-between gap-4 p-3 border-b border-white/7 shrink-0">
            <div>
              <div className="text-sm font-bold text-slate-100">Admin Checkout</div>
              <div className="text-xs text-slate-500 mt-0.5">
                {branchId ? `Sales and stock for ${getBranch(branchId, branches)?.name}` : 'Select an active branch to start checkout'}
              </div>
            </div>
            <div className="w-64">
              <Select label="Checkout Branch" value={branchId || ''} onChange={e => selectCheckoutBranch(e.target.value)}>
                <option value="" disabled>Select a branch</option>
                {activeBranches.map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
              </Select>
            </div>
          </div>
        )}
        {/* Search & Scan */}
        <div className="p-3 border-b border-white/7 shrink-0">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input ref={scanRef} type="text" data-barcode-scan placeholder="📟 Scan barcode or type SKU/barcode (Enter to add)..." value={query}
              onChange={e => setQuery(e.target.value)} onKeyDown={handleScanInput}
              className="w-full pl-9 pr-3 py-2.5 bg-surface-input border border-white/8 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
          </div>
        </div>

        {/* Category filter */}
        <div className="flex gap-2 p-3 overflow-x-auto shrink-0 border-b border-white/7">
          <button onClick={() => setCatFilter('')}
            className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${!catFilter ? 'bg-brand text-gray-900' : 'bg-surface-input text-slate-400 hover:bg-white/8'}`}>
            All
          </button>
          {categories.map(c => (
            <button key={c.id} onClick={() => setCatFilter(c.id === catFilter ? '' : c.id)}
              className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${catFilter === c.id ? 'bg-brand text-gray-900' : 'bg-surface-input text-slate-400 hover:bg-white/8'}`}>
              {c.name}
            </button>
          ))}
        </div>

        {/* Product grid */}
        <div className="flex-1 overflow-y-auto p-3">
          {filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full">
              <div className="text-4xl opacity-20 mb-2">📦</div>
              <p className="text-slate-600 text-sm">No products found</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
              {filteredProducts.map(prod => {
                const inv = getInventory(inventory, branchId, prod.id);
                const rag = getRAGStatus(inventory, branchId, prod.id, products);
                const cat = getCategory(prod.category, categories);
                const nearExpiry = inv.batches.some(b => b.expiryDate && Math.floor((new Date(b.expiryDate) - new Date()) / 86400000) <= (company.expiryWarningDays || 30));
                const dotColor = rag.stock === 'red' ? 'bg-rag-red' : rag.stock === 'amber' ? 'bg-rag-amber' : 'bg-rag-green';
                return (
                  <button key={prod.id} onClick={() => addToCart(prod.id)}
                    className={`text-left bg-surface-input border rounded-xl p-3 hover:border-brand/40 hover:-translate-y-0.5 active:scale-95 transition-all duration-150 ${inv.qty === 0 ? 'opacity-50 cursor-not-allowed border-white/5' : 'border-white/8 cursor-pointer'}`}
                    disabled={inv.qty === 0}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-slate-500">{cat?.name}</span>
                      {nearExpiry && <span className="text-[9px] text-rag-amber bg-rag-amber/10 px-1.5 py-0.5 rounded-full">Near Expiry</span>}
                    </div>
                    <div className="font-semibold text-sm text-slate-100 leading-tight truncate">{prod.name}</div>
                    <div className="text-[10px] text-slate-600 mt-0.5">{prod.sku}</div>
                    <div className="flex items-center justify-between mt-2">
                      <span className="font-bold text-brand text-sm">{fmt(prod.sellPrice)}</span>
                      <div className="flex items-center gap-1">
                        <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                        <span className="text-[10px] text-slate-500">{inv.qty}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Cart Panel */}
      <div className="w-80 shrink-0">
        <CartPanel cart={cart} setCart={setCart} branchId={branchId} products={products} inventory={inventory} onPay={() => setPayOpen(true)} />
      </div>

      <PaymentModal open={payOpen} onClose={() => setPayOpen(false)} cart={cart} products={products} onComplete={handlePay} />
      <ReceiptModal open={!!receipt} onClose={() => setReceipt(null)} sale={receipt} products={products} employees={state.employees} branches={state.branches} company={state.company} />
    </div>
  );
}
