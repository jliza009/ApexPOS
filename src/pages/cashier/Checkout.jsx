// src/pages/cashier/Checkout.jsx
import { useState, useCallback, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { getProduct, getInventory, getCategory, getRAGStatus, computeSaleTotals, nextTxnRef, fmt, fmtDateTime, getEmployee, getBranch } from '../../data/helpers';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import { Input, Select } from '../../components/ui/Input';
import { Search, Trash2, Plus, Minus, Printer, ShoppingCart, ScanBarcode } from 'lucide-react';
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
    <div className="flex h-[440px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-surface-card shadow-card sm:h-[480px] lg:h-full">
      {/* Cart Header */}
      <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-brand brand-foreground flex items-center justify-center shadow-glow-sm">
            <ShoppingCart size={16} strokeWidth={2.2} />
          </div>
          <div>
            <h2 className="font-bold text-sm text-slate-100 leading-tight">Current Order</h2>
            <p className="text-[11px] text-slate-500">
              {cart.length > 0 ? `${cart.reduce((s, i) => s + i.qty, 0)} item(s) added` : 'Ready to scan'}
            </p>
          </div>
        </div>
        {cart.length > 0 && (
          <Button size="xs" variant="teal" onClick={() => setCart([])}>
            <Trash2 size={12} /> Clear
          </Button>
        )}
      </div>

      {/* Cart Items */}
      <div className="flex-1 overflow-y-auto">
        {cart.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full py-16 px-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-surface-input flex items-center justify-center mb-3 text-slate-500">
              <ShoppingCart size={24} strokeWidth={1.6} />
            </div>
            <p className="text-slate-400 text-sm font-semibold">Cart is empty</p>
            <p className="text-slate-500 text-xs mt-1">Scan a barcode or tap any product card</p>
          </div>
        ) : (
          <div className="p-4 space-y-2.5">
            {cart.map(item => {
              const prod = getProduct(item.productId, products);
              const lineTotal = prod.sellPrice * item.qty * (1 - (item.discount || 0) / 100);
              const inv = getInventory(inventory, branchId, item.productId);
              const isExpired = inv.batches.some(b => b.expiryDate && new Date(b.expiryDate) < new Date());
              return (
                <div key={item.productId} className="bg-surface-input border border-white/10 rounded-2xl p-3.5 transition-all">
                  <div className="flex items-start gap-2.5">
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-sm text-slate-100 truncate">{prod?.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{fmt(prod?.sellPrice)} each</div>
                      {isExpired && (
                        <Badge variant="red" className="mt-1.5 text-[10px]">Expired batch</Badge>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(item.productId)}
                      aria-label={`Remove ${prod?.name}`}
                      className="text-slate-500 hover:text-rag-red transition-colors p-1 rounded-lg hover:bg-rag-red-bg shrink-0"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div className="flex items-center justify-between mt-3 gap-2">
                    {/* Qty stepper */}
                    <div className="flex items-center gap-1 bg-surface-card rounded-xl border border-white/8 p-0.5 shadow-sm">
                      <button
                        type="button"
                        onClick={() => updateQty(item.productId, -1)}
                        className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-100 hover:bg-brand/12 transition-all"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="w-7 text-center text-sm font-bold text-slate-100">{item.qty}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.productId, 1)}
                        className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-100 hover:bg-brand/12 transition-all"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                    {/* Discount % */}
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={item.discount || 0}
                        onChange={e => setDiscount(item.productId, e.target.value)}
                        className="w-12 text-center bg-surface-card border border-white/8 rounded-lg px-1 py-1 text-xs font-semibold text-brand focus:outline-none focus:border-brand"
                        placeholder="0"
                      />
                      <span className="text-[11px] font-medium text-slate-500">%</span>
                    </div>
                    <div className="font-extrabold text-sm text-slate-100">{fmt(lineTotal)}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Totals + Pay CTA */}
      <div className="border-t border-white/10 shrink-0 bg-surface/35">
        {cart.length > 0 && (
          <div className="px-5 pt-4 space-y-2">
            <div className="flex justify-between text-xs font-medium text-slate-500">
              <span>Subtotal</span>
              <span className="text-slate-300">{fmt(totals.subtotal)}</span>
            </div>
            {totals.totalDiscount > 0 && (
              <div className="flex justify-between text-xs font-semibold text-rag-amber">
                <span>Discount</span>
                <span>−{fmt(totals.totalDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between items-center text-base font-extrabold text-slate-100 pt-2 border-t border-white/10">
              <span>Total</span>
              <span className="text-brand text-lg">{fmt(totals.grandTotal)}</span>
            </div>
          </div>
        )}
        <div className="p-4">
          <Button variant="primary" size="lg" className="w-full" disabled={cart.length === 0} onClick={onPay}>
            {cart.length === 0 ? 'Add items to checkout' : `Pay Bills — ${fmt(totals.grandTotal)}`}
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
  const [mpesaPhone, setMpesaPhone] = useState('');
  const [mpesaPromptStatus, setMpesaPromptStatus] = useState('idle');
  const mpesaTimer = useRef(null);
  const change = Math.max(0, parseFloat(tendered) - totals.grandTotal);
  const normalizedMpesaPhone = mpesaPhone.replace(/\D/g, '').replace(/^0/, '254');
  const validMpesaPhone = /^254[17]\d{8}$/.test(normalizedMpesaPhone);

  const clearDemoPushTimer = () => {
    if (mpesaTimer.current !== null) {
      window.clearTimeout(mpesaTimer.current);
      mpesaTimer.current = null;
    }
  };

  useEffect(() => () => {
    if (mpesaTimer.current !== null) window.clearTimeout(mpesaTimer.current);
  }, []);

  const handleClose = () => {
    clearDemoPushTimer();
    setMpesaPromptStatus('idle');
    setMethod('');
    setTendered('');
    setMpesaPhone('');
    onClose();
  };

  const startDemoPush = () => {
    clearDemoPushTimer();
    setMpesaPromptStatus('sending');
    mpesaTimer.current = window.setTimeout(() => {
      mpesaTimer.current = null;
      const completed = onComplete('M-Pesa', undefined);
      setMpesaPromptStatus('idle');
      if (completed) {
        setMethod('');
        setMpesaPhone('');
      }
    }, 3000);
  };

  const selectMethod = nextMethod => {
    clearDemoPushTimer();
    setMethod(nextMethod);
    setMpesaPromptStatus('idle');
  };

  return (
    <Modal open={open} onClose={handleClose} title="Process Payment" size="sm"
      footer={<>
        <Button variant="teal" onClick={handleClose}>Cancel</Button>
        <Button variant="primary" disabled={!method || method === 'M-Pesa'} onClick={() => { if (!method || method === 'M-Pesa') return; onComplete(method, parseFloat(tendered)); }}>
          Complete Sale →
        </Button>
      </>}
    >
      <div className="space-y-5">
        <div className="flex items-center justify-between bg-surface-input border border-white/7 rounded-2xl p-4">
          <div className="text-slate-400 text-sm font-medium">Total Due</div>
          <div className="text-2xl font-extrabold text-brand">{fmt(totals.grandTotal)}</div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-2.5">Payment Method *</label>
          <div className="grid grid-cols-3 gap-2.5">
            {['Cash', 'Card', 'M-Pesa'].map(m => (
              <button
                key={m}
                type="button"
                onClick={() => selectMethod(m)}
                className={`py-3 rounded-xl text-sm font-semibold border transition-all duration-150 shadow-button-sm
                  ${method === m
                    ? 'segment-active border-transparent'
                    : 'bg-surface-input border-white/8 text-slate-300 hover:border-brand/40 hover:bg-surface-hover'}`}
              >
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
              <div className="flex justify-between items-center bg-rag-green-bg rounded-xl px-4 py-3">
                <span className="text-sm font-medium text-rag-green">Change Due</span>
                <span className="text-lg font-extrabold text-rag-green">{fmt(change)}</span>
              </div>
            )}
          </div>
        )}
        {method === 'M-Pesa' && (
          <div className="space-y-3">
            <div className="rounded-xl border border-rag-amber/25 bg-rag-amber-bg p-3 text-xs leading-relaxed text-rag-amber">
              <strong>Demo STK Push only.</strong> This does not contact Safaricom, charge a customer, or ask for an M-Pesa PIN. The demo automatically approves after a short delay.
            </div>
            <Input
              label="Customer M-Pesa phone number"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={mpesaPhone}
              onChange={event => { clearDemoPushTimer(); setMpesaPhone(event.target.value); setMpesaPromptStatus('idle'); }}
              placeholder="0712 345 678"
            />
            <p className="text-xs text-slate-500">Enter a Kenyan mobile number to simulate an STK prompt for {fmt(totals.grandTotal)}.</p>
            <Button
              variant="teal"
              className="w-full"
              disabled={!validMpesaPhone || mpesaPromptStatus === 'sending'}
              onClick={startDemoPush}
            >
              {mpesaPromptStatus === 'sending' ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
                  Processing Demo STK Push…
                </>
              ) : 'Send Demo STK Push'}
            </Button>
            {mpesaPromptStatus === 'sending' && (
              <p role="status" aria-live="polite" className="rounded-xl border border-brand/20 bg-brand/5 px-3 py-3 text-center text-sm font-medium text-brand">
                Processing the demo payment. The sale will complete automatically.
              </p>
            )}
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
    <Modal open={open} onClose={onClose} title="Sale Complete" size="sm"
      footer={<>
        <Button variant="teal" onClick={onClose}>Close</Button>
        <Button variant="primary" onClick={print}><Printer size={15} /> Print Receipt</Button>
      </>}
    >
      <div id="receipt-content" className="font-mono text-xs bg-white text-gray-900 p-5 rounded-xl border border-slate-200">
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
      return false;
    }

    dispatch({ type: 'ADD_SALE', payload: sale });
    dispatch({ type: 'DEDUCT_INVENTORY', payload: { items: cart.map(i => ({ branchId, productId: i.productId, qty: i.qty })) } });
    logAudit('SALE', `Sale ${txnRef} — ${fmt(totals.grandTotal)} (${method})`, branchId);
    setReceipt(sale);
    showToast(`Sale complete! ${txnRef}`, 'success');

    setCart([]);
    setPayOpen(false);
    return true;
  };

  const filteredProducts = products.filter(p => {
    const matchQ = !query || p.name.toLowerCase().includes(query.toLowerCase()) || p.sku.toLowerCase().includes(query.toLowerCase()) || (p.barcode && String(p.barcode).toLowerCase().includes(query.toLowerCase()));
    const matchC = !catFilter || p.category === catFilter;
    return matchQ && matchC;
  });

  return (
    <div className="flex flex-col gap-4 lg:h-[calc(100vh-7.5rem)] lg:flex-row lg:gap-5">
      {/* Left: Catalog Area */}
      <div className="flex min-h-[420px] min-w-0 flex-1 flex-col gap-4 lg:min-h-0">
        {/* Admin branch selector bar */}
        {session?.role === 'Admin' && (
          <div className="flex shrink-0 flex-col gap-3 rounded-2xl border border-white/7 bg-surface-card px-4 py-3.5 shadow-card sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5">
            <div>
              <div className="text-sm font-bold text-slate-100">Admin Checkout</div>
              <div className="text-xs text-slate-500 mt-0.5">
                {branchId ? `Sales and stock for ${getBranch(branchId, branches)?.name}` : 'Select an active branch'}
              </div>
            </div>
            <div className="w-full sm:w-60">
              <Select value={branchId || ''} onChange={e => selectCheckoutBranch(e.target.value)} className="py-2">
                <option value="" disabled>Select a branch</option>
                {activeBranches.map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
              </Select>
            </div>
          </div>
        )}

        {/* Filter Pills + Search grouped cleanly on one toolbar row */}
        <div className="flex items-center justify-between gap-3 flex-wrap shrink-0">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setCatFilter('')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200
                ${!catFilter ? 'segment-active' : 'bg-surface-card border border-white/7 text-slate-400 shadow-button-sm hover:text-slate-100 hover:bg-surface-hover'}`}
            >
              All
            </button>
            {categories.map(c => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCatFilter(c.id === catFilter ? '' : c.id)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200
                  ${catFilter === c.id ? 'segment-active' : 'bg-surface-card border border-white/7 text-slate-400 shadow-button-sm hover:text-slate-100 hover:bg-surface-hover'}`}
              >
                {c.name}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72 shrink-0">
            <ScanBarcode size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              ref={scanRef}
              type="text"
              data-barcode-scan
              placeholder="Scan barcode, name, or SKU…"
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={handleScanInput}
              className="w-full pl-10 pr-9 py-2.5 bg-surface-card border border-white/7 rounded-full text-sm text-slate-100 placeholder-slate-500 shadow-button-sm focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition-all"
            />
            <Search size={14} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        </div>

        {/* Product Card Grid */}
        <div className="flex-1 overflow-y-auto pr-1 pb-2">
          {filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full rounded-2xl bg-surface-card border border-white/10 shadow-card py-16">
              <div className="text-4xl opacity-30 mb-2">📦</div>
              <p className="text-slate-500 text-sm font-medium">No matching products found</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {filteredProducts.map(prod => {
                const inv = getInventory(inventory, branchId, prod.id);
                const rag = getRAGStatus(inventory, branchId, prod.id, products);
                const cat = getCategory(prod.category, categories);
                const nearExpiry = inv.batches.some(b => b.expiryDate && Math.floor((new Date(b.expiryDate) - new Date()) / 86400000) <= (company.expiryWarningDays || 30));
                const dotColor = rag.stock === 'red' ? 'bg-rag-red' : rag.stock === 'amber' ? 'bg-rag-amber' : 'bg-rag-green';
                const statusBg = inv.qty === 0 ? 'bg-rag-red-bg text-rag-red' : nearExpiry ? 'bg-rag-amber-bg text-rag-amber' : 'bg-rag-green-bg text-rag-green';
                const initialBadge = prod.name.slice(0, 2).toUpperCase();

                return (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => addToCart(prod.id)}
                    disabled={inv.qty === 0}
                    className={`group text-left bg-surface-card border border-white/10 rounded-2xl p-4 shadow-card transition-all duration-200 flex flex-col justify-between gap-3
                      ${inv.qty === 0
                        ? 'opacity-50 cursor-not-allowed'
                        : 'cursor-pointer hover:-translate-y-0.5 hover:shadow-card-hover hover:border-brand/35 active:scale-[0.98]'}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 text-brand text-xs font-extrabold group-hover:bg-brand group-hover:text-[rgb(var(--brand-foreground))] transition-colors shrink-0">
                        {initialBadge}
                      </span>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${statusBg}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                        {inv.qty === 0 ? 'Out' : nearExpiry ? 'Expiring' : `${inv.qty}`}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <div className="font-bold text-sm text-slate-100 leading-snug line-clamp-2">{prod.name}</div>
                      <div className="text-[11px] text-slate-500 mt-1 truncate">
                        {cat?.name || 'General'} · {prod.sku}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2.5 border-t border-white/6">
                      <span className="font-extrabold text-brand text-sm">{fmt(prod.sellPrice)}</span>
                      <span className="text-[11px] font-semibold text-slate-400 group-hover:text-brand transition-colors">
                        + Add
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right: Order Cart Panel */}
      <div className="w-full shrink-0 lg:h-full lg:w-[340px]">
        <CartPanel cart={cart} setCart={setCart} branchId={branchId} products={products} inventory={inventory} onPay={() => setPayOpen(true)} />
      </div>

      <PaymentModal open={payOpen} onClose={() => setPayOpen(false)} cart={cart} products={products} onComplete={handlePay} />
      <ReceiptModal open={!!receipt} onClose={() => setReceipt(null)} sale={receipt} products={products} employees={state.employees} branches={state.branches} company={state.company} />
    </div>
  );
}
