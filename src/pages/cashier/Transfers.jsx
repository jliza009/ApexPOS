// src/pages/cashier/Transfers.jsx
import { useState } from 'react';
import { Plus, CheckCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getProduct, getBranch, getEmployee, getInventory, fmtDateTime } from '../../data/helpers';
import DataTable, { Th, Td, Tr, TableEmpty } from '../../components/ui/Table';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import { Input, Select, FormRow } from '../../components/ui/Input';
import Card from '../../components/ui/Card';

function TransferModal({ open, onClose }) {
  const { state, dispatch, logAudit, showToast } = useApp();
  const { session, branches, products, inventory } = state;
  const branchId = session?.branchId;

  const [prodId, setProdId] = useState('');
  const [qty, setQty] = useState('');
  const [dest, setDest] = useState('');

  const otherBranches = branches.filter(b => b.active && b.id !== branchId);
  const inv = prodId ? getInventory(inventory, branchId, prodId) : null;

  const submit = () => {
    const n = parseInt(qty);
    if (!prodId || !n || !dest) { showToast('All fields required', 'error'); return; }
    if (n > inv.qty) { showToast('Insufficient stock', 'error'); return; }

    const t = { id: 'trn_' + Date.now(), fromBranch: branchId, toBranch: dest, productId: prodId, qty: n, initiatedBy: session.employeeId, confirmedBy: null, status: 'Pending', createdAt: new Date().toISOString(), confirmedAt: null };
    dispatch({ type: 'ADD_TRANSFER', payload: t });
    logAudit('TRANSFER_INIT', `Transfer initiated: ${n}× ${getProduct(prodId, products)?.name} → ${getBranch(dest, branches)?.name}`, branchId);
    showToast('Transfer initiated — awaiting confirmation', 'success');
    setProdId(''); setQty(''); setDest('');
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Initiate Transfer" size="sm"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={submit}>Send Transfer</Button></>}
    >
      <div className="space-y-4">
        <Select label="Product *" value={prodId} onChange={e => setProdId(e.target.value)}>
          <option value="">— Select product —</option>
          {products.map(p => { const i = getInventory(inventory, branchId, p.id); return <option key={p.id} value={p.id}>{p.name} ({i.qty} in stock)</option>; })}
        </Select>
        <FormRow>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Quantity *</label>
            <input type="number" min={1} max={inv?.qty} value={qty} onChange={e => setQty(e.target.value)}
              className="w-full bg-surface-input border border-white/8 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20" />
            {inv && <p className="text-[10px] text-slate-600 mt-1">{inv.qty} available</p>}
          </div>
          <Select label="Destination Branch *" value={dest} onChange={e => setDest(e.target.value)}>
            <option value="">— Select —</option>
            {otherBranches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </Select>
        </FormRow>
      </div>
    </Modal>
  );
}

export default function Transfers() {
  const { state, dispatch, logAudit, showToast } = useApp();
  const { session, transfers, products, branches, employees, inventory } = state;
  const branchId = session?.branchId;
  const isAdmin = session?.role === 'Admin';

  const [open, setOpen] = useState(false);

  const myTransfers = isAdmin ? transfers : transfers.filter(t => t.fromBranch === branchId || t.toBranch === branchId);
  const pendingIncoming = transfers.filter(t => t.status === 'Pending' && t.toBranch === branchId);

  const confirm = (t) => {
    const inv = getInventory(inventory, t.fromBranch, t.productId);
    dispatch({ type: 'DEDUCT_INVENTORY', payload: { items: [{ branchId: t.fromBranch, productId: t.productId, qty: t.qty }] } });
    const destInv = getInventory(inventory, t.toBranch, t.productId);
    dispatch({ type: 'UPDATE_INVENTORY', payload: { branchId: t.toBranch, productId: t.productId, qty: destInv.qty + t.qty, batches: destInv.batches } });
    dispatch({ type: 'CONFIRM_TRANSFER', payload: { id: t.id, by: session.employeeId, at: new Date().toISOString() } });
    logAudit('TRANSFER_CONFIRM', `Transfer confirmed: ${t.qty}× ${getProduct(t.productId, products)?.name} from ${getBranch(t.fromBranch, branches)?.name}`, t.toBranch);
    showToast('Transfer confirmed — inventory updated', 'success');
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div><h1 className="text-2xl font-bold text-slate-100">Stock Transfers</h1><p className="text-sm text-slate-500 mt-0.5">Initiate and confirm stock movements between branches</p></div>
        <Button variant="primary" onClick={() => setOpen(true)}><Plus size={16} /> Initiate Transfer</Button>
      </div>

      {/* Pending incoming */}
      {pendingIncoming.length > 0 && (
        <Card className="p-5 mb-5 border-rag-amber/30">
          <h3 className="font-bold text-rag-amber mb-3">📥 Incoming Transfers — Awaiting Confirmation</h3>
          <div className="space-y-2">
            {pendingIncoming.map(t => {
              const prod = getProduct(t.productId, products);
              const from = getBranch(t.fromBranch, branches);
              return (
                <div key={t.id} className="flex items-center gap-4 bg-surface-input border border-white/7 rounded-xl p-3">
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm text-slate-100">{t.qty}× {prod?.name}</div>
                    <div className="text-xs text-slate-500">From: {from?.name} · {fmtDateTime(t.createdAt)}</div>
                  </div>
                  <Button size="sm" variant="primary" onClick={() => confirm(t)}><CheckCircle size={13} /> Confirm</Button>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* History */}
      <DataTable>
        <div className="px-5 py-3.5 border-b border-white/7 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-300">Transfer History</h3>
          <Badge variant="muted">{myTransfers.length} records</Badge>
        </div>
        <table className="w-full">
          <thead><tr><Th>Date</Th><Th>Product</Th><Th>Qty</Th><Th>From</Th><Th>To</Th><Th>Initiated By</Th><Th>Status</Th></tr></thead>
          <tbody>
            {myTransfers.length === 0 ? <TableEmpty icon="🔄" message="No transfers yet" /> : myTransfers.map(t => (
              <Tr key={t.id}>
                <Td><span className="text-xs whitespace-nowrap">{fmtDateTime(t.createdAt)}</span></Td>
                <Td><span className="font-medium">{getProduct(t.productId, products)?.name}</span></Td>
                <Td>{t.qty}</Td>
                <Td>{getBranch(t.fromBranch, branches)?.name}</Td>
                <Td>{getBranch(t.toBranch, branches)?.name}</Td>
                <Td>{getEmployee(t.initiatedBy, employees)?.name}</Td>
                <Td><Badge variant={t.status === 'Confirmed' ? 'green' : 'amber'}>{t.status}</Badge></Td>
              </Tr>
            ))}
          </tbody>
        </table>
      </DataTable>

      <TransferModal open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
