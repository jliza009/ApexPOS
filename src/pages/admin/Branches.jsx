// src/pages/admin/Branches.jsx
import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import DataTable, { TableToolbar, Th, Td, Tr, TableEmpty, useTableFilter } from '../../components/ui/Table';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal, { ConfirmModal } from '../../components/ui/Modal';
import { Input, FormRow } from '../../components/ui/Input';

function BranchModal({ open, onClose, branch }) {
  const { dispatch, logAudit, showToast } = useApp();
  const [form, setForm] = useState(branch || { name:'', address:'', contact:'', hours:'' });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const save = () => {
    if (!form.name || !form.address) { showToast('Name and address are required', 'error'); return; }
    if (branch) {
      dispatch({ type:'UPDATE_BRANCH', payload: { ...branch, ...form } });
      logAudit('BRANCH_EDIT', `Branch "${form.name}" updated`);
      showToast('Branch updated', 'success');
    } else {
      const nb = { id: 'br_' + Date.now(), ...form, active: true };
      dispatch({ type:'ADD_BRANCH', payload: nb });
      logAudit('BRANCH_CREATE', `Branch "${form.name}" created`);
      showToast('Branch created', 'success');
    }
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={branch ? 'Edit Branch' : 'Add New Branch'} size="md"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Save Branch</Button></>}
    >
      <div className="space-y-4">
        <Input label="Branch Name *" value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Westlands Branch" />
        <Input label="Address *" value={form.address} onChange={e => set('address', e.target.value)} placeholder="Full physical address" />
        <FormRow>
          <Input label="Contact Number" value={form.contact} onChange={e => set('contact', e.target.value)} placeholder="+254..." />
          <Input label="Operating Hours" value={form.hours} onChange={e => set('hours', e.target.value)} placeholder="08:00–22:00" />
        </FormRow>
      </div>
    </Modal>
  );
}

export default function Branches() {
  const { state, dispatch, logAudit, showToast } = useApp();
  const { filtered, setQuery } = useTableFilter(state.branches, ['name', 'address']);
  const [modal, setModal] = useState({ open: false, branch: null });
  const [delConfirm, setDelConfirm] = useState(null);

  const softDelete = (branch) => {
    dispatch({ type:'UPDATE_BRANCH', payload: { ...branch, active: false } });
    logAudit('BRANCH_DELETE', `Branch "${branch.name}" soft-deleted`);
    showToast('Branch deactivated (historical data preserved)', 'warning');
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div><h1 className="text-2xl font-bold text-slate-100">Branches</h1><p className="text-sm text-slate-500 mt-0.5">Manage store locations</p></div>
        <Button variant="primary" onClick={() => setModal({ open: true, branch: null })}><Plus size={16} /> Add Branch</Button>
      </div>

      <DataTable>
        <TableToolbar onSearch={setQuery} searchPlaceholder="Search branches...">
          <Badge variant="brand">{state.branches.filter(b => b.active).length} Active</Badge>
        </TableToolbar>
        <table className="w-full">
          <thead><tr>
            <Th>Branch Name</Th><Th>Address</Th><Th>Contact</Th><Th>Hours</Th><Th>Status</Th><Th>Actions</Th>
          </tr></thead>
          <tbody>
            {filtered.length === 0 ? <TableEmpty message="No branches found" /> : filtered.map(b => (
              <Tr key={b.id}>
                <Td><span className="font-semibold">{b.name}</span></Td>
                <Td className="text-slate-400">{b.address}</Td>
                <Td>{b.contact}</Td>
                <Td>{b.hours}</Td>
                <Td><Badge variant={b.active ? 'green' : 'muted'}>{b.active ? 'Active' : 'Inactive'}</Badge></Td>
                <Td>
                  <div className="flex gap-2">
                    <Button size="sm" variant="secondary" onClick={() => setModal({ open: true, branch: b })}><Pencil size={13} /></Button>
                    {b.active && <Button size="sm" variant="danger" onClick={() => setDelConfirm(b)}><Trash2 size={13} /></Button>}
                  </div>
                </Td>
              </Tr>
            ))}
          </tbody>
        </table>
      </DataTable>

      <BranchModal open={modal.open} onClose={() => setModal({ open: false, branch: null })} branch={modal.branch} />
      <ConfirmModal open={!!delConfirm} onClose={() => setDelConfirm(null)}
        title={`Delete "${delConfirm?.name}"?`}
        message="This will soft-delete the branch. All historical data will be preserved and the branch can be reactivated."
        confirmLabel="Delete" danger
        onConfirm={() => softDelete(delConfirm)}
      />
    </div>
  );
}
