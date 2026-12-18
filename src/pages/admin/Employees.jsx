// src/pages/admin/Employees.jsx
import { useState } from 'react';
import { Plus, Pencil } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import DataTable, { TableToolbar, Th, Td, Tr, TableEmpty, useTableFilter } from '../../components/ui/Table';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import { Input, Select, FormRow } from '../../components/ui/Input';
import { getTodayRoster, getBranch, initials } from '../../data/helpers';

function EmployeeModal({ open, onClose, employee }) {
  const { dispatch, logAudit, showToast } = useApp();
  const blank = { name:'', nationalId:'', phone:'', email:'', role:'Cashier', pin:'', active:true };
  const [form, setForm] = useState(employee || blank);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const save = () => {
    if (!form.name || !form.pin) { showToast('Name and PIN required', 'error'); return; }
    if (employee) {
      dispatch({ type:'UPDATE_EMPLOYEE', payload: { ...employee, ...form } });
      logAudit('EMPLOYEE_EDIT', `Employee "${form.name}" updated`);
    } else {
      dispatch({ type:'ADD_EMPLOYEE', payload: { id:'emp_'+Date.now(), ...form } });
      logAudit('EMPLOYEE_CREATE', `Employee "${form.name}" added`);
    }
    showToast('Employee saved', 'success');
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={employee ? 'Edit Employee' : 'Add Employee'} size="md"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Save Employee</Button></>}
    >
      <div className="space-y-4">
        <Input label="Full Name *" value={form.name} onChange={e => set('name', e.target.value)} />
        <FormRow>
          <Input label="National ID" value={form.nationalId} onChange={e => set('nationalId', e.target.value)} />
          <Select label="Role" value={form.role} onChange={e => set('role', e.target.value)}>
            <option value="Cashier">Cashier</option>
            <option value="Admin">Admin</option>
          </Select>
        </FormRow>
        <FormRow>
          <Input label="Phone" value={form.phone} onChange={e => set('phone', e.target.value)} />
          <Input label="Email" type="email" value={form.email} onChange={e => set('email', e.target.value)} />
        </FormRow>
        <Input label="PIN *" type="password" value={form.pin} onChange={e => set('pin', e.target.value)} placeholder="4–6 digit PIN" maxLength={6} />
      </div>
    </Modal>
  );
}

export default function Employees() {
  const { state } = useApp();
  const { filtered, setQuery } = useTableFilter(state.employees, ['name', 'role', 'email']);
  const [modal, setModal] = useState({ open: false, employee: null });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div><h1 className="text-2xl font-bold text-slate-100">Employees</h1><p className="text-sm text-slate-500 mt-0.5">Manage staff records and access roles</p></div>
        <Button variant="primary" onClick={() => setModal({ open:true, employee:null })}><Plus size={16} /> Add Employee</Button>
      </div>
      <div className="flex gap-3 mb-4">
        <Badge variant="brand">👤 {state.employees.filter(e=>e.role==='Admin'&&e.active).length} Admins</Badge>
        <Badge variant="muted">💼 {state.employees.filter(e=>e.role==='Cashier'&&e.active).length} Cashiers</Badge>
      </div>
      <DataTable>
        <TableToolbar onSearch={setQuery} searchPlaceholder="Search employees..." />
        <table className="w-full">
          <thead><tr><Th>Employee</Th><Th>National ID</Th><Th>Phone</Th><Th>Email</Th><Th>Role</Th><Th>Today</Th><Th>Status</Th><Th></Th></tr></thead>
          <tbody>
            {filtered.length === 0 ? <TableEmpty message="No employees found" /> : filtered.map(emp => {
              const todayBranch = getTodayRoster(state.roster, emp.id);
              const br = todayBranch && todayBranch !== 'OFF' ? getBranch(todayBranch, state.branches) : null;
              const todayLabel = todayBranch === 'OFF' ? 'Day Off' : br ? br.name : 'Unrostered';
              return (
                <Tr key={emp.id}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand to-indigo-500 flex items-center justify-center text-[11px] font-bold text-white shrink-0">
                        {initials(emp.name)}
                      </div>
                      <span className="font-semibold">{emp.name}</span>
                    </div>
                  </Td>
                  <Td className="text-slate-400">{emp.nationalId}</Td>
                  <Td>{emp.phone}</Td>
                  <Td className="text-slate-400">{emp.email}</Td>
                  <Td><Badge variant={emp.role==='Admin'?'brand':'muted'}>{emp.role}</Badge></Td>
                  <Td><span className="text-xs text-slate-500">{todayLabel}</span></Td>
                  <Td><Badge variant={emp.active?'green':'red'}>{emp.active?'Active':'Inactive'}</Badge></Td>
                  <Td><Button size="sm" variant="secondary" onClick={() => setModal({ open:true, employee:emp })}><Pencil size={13} /></Button></Td>
                </Tr>
              );
            })}
          </tbody>
        </table>
      </DataTable>
      <EmployeeModal open={modal.open} onClose={() => setModal({ open:false, employee:null })} employee={modal.employee} />
    </div>
  );
}
