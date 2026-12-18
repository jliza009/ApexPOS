// src/pages/admin/Suppliers.jsx
import { useState } from 'react';
import { Plus, Pencil, History } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import DataTable, { TableToolbar, Th, Td, Tr, TableEmpty, useTableFilter } from '../../components/ui/Table';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { Input, Textarea, FormRow } from '../../components/ui/Input';
import { getProduct, getBranch, fmtDateTime } from '../../data/helpers';

function SupplierModal({ open, onClose, supplier }) {
  const { dispatch, logAudit, showToast } = useApp();
  const [form, setForm] = useState(supplier || { name:'', contact:'', phone:'', email:'', notes:'' });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const save = () => {
    if (!form.name) { showToast('Supplier name is required', 'error'); return; }
    if (supplier) {
      dispatch({ type:'UPDATE_SUPPLIER', payload: { ...supplier, ...form } });
      logAudit('SUPPLIER_EDIT', `Supplier "${form.name}" updated`);
    } else {
      dispatch({ type:'ADD_SUPPLIER', payload: { id:'sup_'+Date.now(), ...form } });
      logAudit('SUPPLIER_CREATE', `Supplier "${form.name}" created`);
    }
    showToast('Supplier saved', 'success');
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={supplier ? 'Edit Supplier' : 'Add Supplier'} size="md"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Save</Button></>}
    >
      <div className="space-y-4">
        <Input label="Supplier Name *" value={form.name} onChange={e => set('name', e.target.value)} />
        <FormRow>
          <Input label="Contact Person" value={form.contact} onChange={e => set('contact', e.target.value)} />
          <Input label="Phone" value={form.phone} onChange={e => set('phone', e.target.value)} />
        </FormRow>
        <Input label="Email" type="email" value={form.email} onChange={e => set('email', e.target.value)} />
        <Textarea label="Notes" value={form.notes} onChange={e => set('notes', e.target.value)} />
      </div>
    </Modal>
  );
}

function HistoryModal({ open, onClose, supplier, goodsReceiving, products }) {
  const entries = goodsReceiving.filter(g => g.supplierId === supplier?.id);
  return (
    <Modal open={open} onClose={onClose} title={`Purchase History: ${supplier?.name}`} size="lg"
      footer={<Button variant="secondary" onClick={onClose}>Close</Button>}
    >
      {entries.length === 0 ? (
        <p className="text-slate-500 text-sm">No receiving history yet.</p>
      ) : (
        <div className="space-y-3">
          {entries.map(e => (
            <div key={e.id} className="bg-surface-input border border-white/7 rounded-xl p-4">
              <div className="flex justify-between text-xs text-slate-500 mb-2">
                <span>{fmtDateTime(e.createdAt)}</span>
                <span>{getBranch(e.branchId)?.name}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {e.items.map((item, i) => (
                  <span key={i} className="bg-surface-card text-xs text-slate-300 px-2.5 py-1 rounded-lg border border-white/7">
                    {item.qty}× {getProduct(item.productId, products)?.name}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}

export default function Suppliers() {
  const { state } = useApp();
  const { filtered, setQuery } = useTableFilter(state.suppliers, ['name', 'contact', 'email']);
  const [modal, setModal] = useState({ open: false, supplier: null });
  const [histModal, setHistModal] = useState({ open: false, supplier: null });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div><h1 className="text-2xl font-bold text-slate-100">Suppliers</h1><p className="text-sm text-slate-500 mt-0.5">Manage supplier records and purchase history</p></div>
        <Button variant="primary" onClick={() => setModal({ open: true, supplier: null })}><Plus size={16} /> Add Supplier</Button>
      </div>

      <DataTable>
        <TableToolbar onSearch={setQuery} searchPlaceholder="Search suppliers..." />
        <table className="w-full">
          <thead><tr><Th>Supplier</Th><Th>Contact Person</Th><Th>Phone</Th><Th>Email</Th><Th>Notes</Th><Th>Actions</Th></tr></thead>
          <tbody>
            {filtered.length === 0 ? <TableEmpty message="No suppliers found" /> : filtered.map(s => (
              <Tr key={s.id}>
                <Td><span className="font-semibold">{s.name}</span></Td>
                <Td>{s.contact}</Td>
                <Td>{s.phone}</Td>
                <Td className="text-slate-400">{s.email}</Td>
                <Td className="text-slate-500 text-xs max-w-[200px] truncate">{s.notes}</Td>
                <Td>
                  <div className="flex gap-2">
                    <Button size="sm" variant="secondary" onClick={() => setHistModal({ open:true, supplier:s })}><History size={13} /></Button>
                    <Button size="sm" variant="secondary" onClick={() => setModal({ open:true, supplier:s })}><Pencil size={13} /></Button>
                  </div>
                </Td>
              </Tr>
            ))}
          </tbody>
        </table>
      </DataTable>

      <SupplierModal open={modal.open} onClose={() => setModal({ open:false, supplier:null })} supplier={modal.supplier} />
      <HistoryModal open={histModal.open} onClose={() => setHistModal({ open:false, supplier:null })} supplier={histModal.supplier} goodsReceiving={state.goodsReceiving} products={state.products} />
    </div>
  );
}
