// src/pages/superadmin/Domains.jsx
import { useState } from 'react';
import { Plus, Building2, UserPlus, Eye, EyeOff } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import { Input, Select } from '../../components/ui/Input';
import DataTable, { Th, Td, Tr, TableEmpty } from '../../components/ui/Table';

const EMPTY_EMP = { name: '', role: 'Admin', pin: '', confirmPin: '' };

export default function Domains() {
  const { state, dispatch, showToast } = useApp();

  // ── New Domain modal ─────────────────────────────────────────────────
  const [domainOpen, setDomainOpen] = useState(false);
  const [domainName, setDomainName] = useState('');
  const [domainCode, setDomainCode] = useState('');
  const [domainSaving, setDomainSaving] = useState(false);

  // ── Add Employee modal ───────────────────────────────────────────────
  const [empOpen, setEmpOpen] = useState(false);
  const [activeDomain, setActiveDomain] = useState(null); // the domain we're adding an emp to
  const [emp, setEmp] = useState(EMPTY_EMP);
  const [showPin, setShowPin] = useState(false);
  const [empSaving, setEmpSaving] = useState(false);

  // ── Handlers ─────────────────────────────────────────────────────────
  const createDomain = async () => {
    if (!domainName.trim() || !domainCode.trim()) {
      showToast('Name and code are required', 'error');
      return;
    }
    setDomainSaving(true);
    try {
      const domain = await api.createDomain(domainName.trim(), domainCode.trim());
      dispatch({ type: 'ADD_DOMAIN', payload: domain });
      showToast(`Domain "${domain.name}" created — add employees below`, 'success');
      setDomainOpen(false);
      setDomainName('');
      setDomainCode('');
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setDomainSaving(false);
    }
  };

  const toggleActive = async (d) => {
    try {
      await api.updateDomain(d.id, { active: !d.active });
      dispatch({ type: 'UPDATE_DOMAIN', payload: { ...d, active: !d.active } });
      showToast('Domain updated', 'success');
    } catch (e) {
      showToast(e.message, 'error');
    }
  };

  const openAddEmployee = (domain) => {
    setActiveDomain(domain);
    setEmp(EMPTY_EMP);
    setShowPin(false);
    setEmpOpen(true);
  };

  const createEmployee = async () => {
    if (!emp.name.trim()) { showToast('Employee name is required', 'error'); return; }
    if (!/^\d{4,6}$/.test(emp.pin)) { showToast('PIN must be 4–6 digits', 'error'); return; }
    if (emp.pin !== emp.confirmPin) { showToast('PINs do not match', 'error'); return; }

    setEmpSaving(true);
    try {
      const id = 'emp_' + Date.now();
      const payload = {
        id,
        name: emp.name.trim(),
        role: emp.role,
        pin: emp.pin,
        nationalId: '',
        phone: '',
        email: '',
        assignedBranchId: null,
        active: true,
      };
      await api.createEmployee(activeDomain.id, payload);
      dispatch({ type: 'ADD_EMPLOYEE', payload: { ...payload, domainId: activeDomain.id } });
      showToast(`${emp.role} "${emp.name.trim()}" added to ${activeDomain.name}`, 'success');
      setEmpOpen(false);
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setEmpSaving(false);
    }
  };

  return (
    <div>
      {/* ── Header ── */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Domains</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Each domain is a separate business tenant with its own staff, branches, and catalog.
          </p>
        </div>
        <Button variant="primary" onClick={() => setDomainOpen(true)}>
          <Plus size={16} /> New domain
        </Button>
      </div>

      {/* ── Domains table ── */}
      <DataTable>
        <table className="w-full">
          <thead>
            <tr>
              <Th>Domain</Th>
              <Th>Code</Th>
              <Th>Status</Th>
              <Th>Actions</Th>
            </tr>
          </thead>
          <tbody>
            {state.domains.length === 0 ? (
              <TableEmpty message="No domains yet — create one above" />
            ) : (
              state.domains.map((d) => (
                <Tr key={d.id}>
                  <Td>
                    <div className="flex items-center gap-2">
                      <Building2 size={16} className="text-brand shrink-0" />
                      <span className="font-semibold">{d.name}</span>
                    </div>
                  </Td>
                  <Td>
                    <code className="text-xs bg-surface-input px-2 py-0.5 rounded">{d.code}</code>
                  </Td>
                  <Td>
                    <Badge variant={d.active ? 'green' : 'red'}>{d.active ? 'Active' : 'Inactive'}</Badge>
                  </Td>
                  <Td>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => openAddEmployee(d)}
                        title={`Add employee to ${d.name}`}
                      >
                        <UserPlus size={14} /> Add Employee
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => toggleActive(d)}>
                        {d.active ? 'Deactivate' : 'Activate'}
                      </Button>
                    </div>
                  </Td>
                </Tr>
              ))
            )}
          </tbody>
        </table>
      </DataTable>

      {/* ── New Domain Modal ── */}
      <Modal
        open={domainOpen}
        onClose={() => setDomainOpen(false)}
        title="Create domain"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDomainOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={createDomain} disabled={domainSaving}>
              {domainSaving ? 'Creating…' : 'Create domain'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Business name *"
            value={domainName}
            onChange={(e) => setDomainName(e.target.value)}
            placeholder="e.g. Apex Supermarkets"
          />
          <Input
            label="Short code *"
            value={domainCode}
            onChange={(e) => setDomainCode(e.target.value.toUpperCase())}
            placeholder="e.g. APEX"
            maxLength={12}
          />
          <p className="text-xs text-slate-500">
            After creating the domain, use the <strong className="text-slate-300">Add Employee</strong> button to provision your first Admin.
          </p>
        </div>
      </Modal>

      {/* ── Add Employee Modal ── */}
      <Modal
        open={empOpen}
        onClose={() => setEmpOpen(false)}
        title={`Add employee — ${activeDomain?.name}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEmpOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={createEmployee} disabled={empSaving}>
              {empSaving ? 'Saving…' : 'Add employee'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Full name *"
            value={emp.name}
            onChange={(e) => setEmp(p => ({ ...p, name: e.target.value }))}
            placeholder="e.g. Jane Wanjiru"
            autoFocus
          />

          <Select
            label="Role *"
            value={emp.role}
            onChange={(e) => setEmp(p => ({ ...p, role: e.target.value }))}
          >
            <option value="Admin">Admin</option>
            <option value="Cashier">Cashier</option>
          </Select>

          {/* PIN field with toggle visibility */}
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
              PIN (4–6 digits) *
            </label>
            <div className="relative">
              <input
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={6}
                value={emp.pin}
                onChange={(e) => setEmp(p => ({ ...p, pin: e.target.value.replace(/\D/g, '') }))}
                placeholder="e.g. 1234"
                className="w-full bg-surface-input border border-white/10 focus:border-brand rounded-xl px-4 py-2.5 pr-10 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand/20 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPin(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                {showPin ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Confirm PIN *
            </label>
            <input
              type={showPin ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={6}
              value={emp.confirmPin}
              onChange={(e) => setEmp(p => ({ ...p, confirmPin: e.target.value.replace(/\D/g, '') }))}
              placeholder="Re-enter PIN"
              className="w-full bg-surface-input border border-white/10 focus:border-brand rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand/20 transition-all"
            />
          </div>

          <div className="bg-brand/5 border border-brand/20 rounded-xl px-4 py-3 text-xs text-slate-400 leading-relaxed">
            💡 <strong className="text-slate-300">Admin</strong> employees can log in from any branch without a roster. 
            <strong className="text-slate-300"> Cashiers</strong> must be rostered for the day before they can log in.
          </div>
        </div>
      </Modal>
    </div>
  );
}
