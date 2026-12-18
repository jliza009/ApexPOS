// src/pages/superadmin/SuperAdminEmployees.jsx
import { useState, useEffect, useCallback } from 'react';
import { Users, KeyRound, Search, Filter, Plus, Eye, EyeOff, Building2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import { Input, Select } from '../../components/ui/Input';
import DataTable, { Th, Td, Tr, TableEmpty } from '../../components/ui/Table';

export default function SuperAdminEmployees() {
  const { state, showToast } = useApp();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [domainFilter, setDomainFilter] = useState('');

  // ── Reset PIN Modal state ──
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [resetting, setResetting] = useState(false);

  // ── Add Employee Modal state ──
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newEmpDomain, setNewEmpDomain] = useState('');
  const [newEmpName, setNewEmpName] = useState('');
  const [newEmpRole, setNewEmpRole] = useState('Admin');
  const [newEmpPin, setNewEmpPin] = useState('');
  const [newEmpConfirmPin, setNewEmpConfirmPin] = useState('');
  const [adding, setAdding] = useState(false);

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getSuperAdminEmployees();
      setEmployees(data);
    } catch (e) {
      showToast(e.message || 'Failed to load employees', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  // ── Reset PIN Handler ──
  const handleOpenReset = (emp) => {
    setSelectedEmp(emp);
    setNewPin('');
    setConfirmPin('');
    setShowPin(false);
    setResetModalOpen(true);
  };

  const handleResetPin = async () => {
    if (!/^\d{4,6}$/.test(newPin)) {
      showToast('PIN must be 4–6 numeric digits', 'error');
      return;
    }
    if (newPin !== confirmPin) {
      showToast('PINs do not match', 'error');
      return;
    }

    setResetting(true);
    try {
      await api.resetEmployeePin(selectedEmp.id, newPin);
      showToast(`PIN reset successfully for ${selectedEmp.name}`, 'success');
      setResetModalOpen(false);
    } catch (e) {
      showToast(e.message || 'Failed to reset PIN', 'error');
    } finally {
      setResetting(false);
    }
  };

  // ── Add Employee Handler ──
  const handleAddEmployee = async () => {
    const targetDomain = newEmpDomain || state.domains[0]?.id;
    if (!targetDomain) {
      showToast('Please select a domain', 'error');
      return;
    }
    if (!newEmpName.trim()) {
      showToast('Employee name is required', 'error');
      return;
    }
    if (!/^\d{4,6}$/.test(newEmpPin)) {
      showToast('PIN must be 4–6 numeric digits', 'error');
      return;
    }
    if (newEmpPin !== newEmpConfirmPin) {
      showToast('PINs do not match', 'error');
      return;
    }

    setAdding(true);
    try {
      const id = 'emp_' + Date.now();
      const payload = {
        id,
        name: newEmpName.trim(),
        role: newEmpRole,
        pin: newEmpPin,
        nationalId: '',
        phone: '',
        email: '',
        assignedBranchId: null,
        active: true,
      };
      await api.createEmployee(targetDomain, payload);
      showToast(`${newEmpRole} "${newEmpName.trim()}" created successfully`, 'success');
      setAddModalOpen(false);
      setNewEmpName('');
      setNewEmpPin('');
      setNewEmpConfirmPin('');
      await fetchEmployees();
    } catch (e) {
      showToast(e.message || 'Failed to add employee', 'error');
    } finally {
      setAdding(false);
    }
  };

  // Filtered employees list
  const filtered = employees.filter((e) => {
    const matchSearch =
      !search ||
      (e.name && e.name.toLowerCase().includes(search.toLowerCase())) ||
      (e.domainName && e.domainName.toLowerCase().includes(search.toLowerCase())) ||
      (e.role && e.role.toLowerCase().includes(search.toLowerCase()));
    const matchDomain = !domainFilter || e.domainId === domainFilter;
    return matchSearch && matchDomain;
  });

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">All Employees</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Super Admin management panel — view all employees across domains and reset their login PINs
          </p>
        </div>
        <Button variant="primary" onClick={() => setAddModalOpen(true)}>
          <Plus size={16} /> Add Employee
        </Button>
      </div>

      {/* ── Filters Bar ── */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[240px]">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search by name, role, domain..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-surface-card border border-white/8 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-200 focus:outline-none focus:border-brand"
          />
        </div>
        {state.domains.length > 1 && (
          <div className="w-[200px]">
            <Select value={domainFilter} onChange={(e) => setDomainFilter(e.target.value)}>
              <option value="">All Domains ({employees.length})</option>
              {state.domains.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </Select>
          </div>
        )}
      </div>

      {/* ── Employee Table ── */}
      <DataTable>
        <table className="w-full text-left">
          <thead>
            <tr>
              <Th>Employee Name</Th>
              <Th>Role</Th>
              <Th>Domain</Th>
              <Th>Assigned Store</Th>
              <Th>Status</Th>
              <Th className="text-right">Actions</Th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TableEmpty message="Loading employees..." />
            ) : filtered.length === 0 ? (
              <TableEmpty message="No employees found" />
            ) : (
              filtered.map((e) => (
                <Tr key={e.id}>
                  <Td>
                    <div className="font-semibold text-slate-100">{e.name}</div>
                    <div className="text-xs text-slate-500">{e.id}</div>
                  </Td>
                  <Td>
                    <Badge variant={e.role === 'Admin' ? 'indigo' : 'cyan'}>
                      {e.role}
                    </Badge>
                  </Td>
                  <Td>
                    <div className="flex items-center gap-1.5 text-slate-300 font-medium">
                      <Building2 size={14} className="text-brand shrink-0" />
                      <span>{e.domainName || 'Default'}</span>
                    </div>
                  </Td>
                  <Td className="text-slate-400">
                    {e.branchName || <span className="text-slate-600 font-normal">All Stores</span>}
                  </Td>
                  <Td>
                    <Badge variant={e.active ? 'green' : 'red'}>
                      {e.active ? 'Active' : 'Inactive'}
                    </Badge>
                  </Td>
                  <Td className="text-right">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleOpenReset(e)}
                      className="inline-flex items-center gap-1.5"
                    >
                      <KeyRound size={14} className="text-brand" /> Reset PIN
                    </Button>
                  </Td>
                </Tr>
              ))
            )}
          </tbody>
        </table>
      </DataTable>

      {/* ── Reset PIN Modal ── */}
      <Modal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title={`Reset PIN — ${selectedEmp?.name}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setResetModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleResetPin} disabled={resetting}>
              {resetting ? 'Saving...' : 'Update PIN'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-400">
            Enter a new 4–6 digit PIN for <strong className="text-slate-200">{selectedEmp?.name}</strong> ({selectedEmp?.role} at {selectedEmp?.domainName}).
          </p>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
              New PIN (4–6 digits) *
            </label>
            <div className="relative">
              <input
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={6}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 1234"
                className="w-full bg-surface-input border border-white/10 focus:border-brand rounded-xl px-4 py-2.5 pr-10 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand/20 transition-all"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowPin((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                {showPin ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Confirm New PIN *
            </label>
            <input
              type={showPin ? 'text' : 'password'}
              inputMode="numeric"
              maxLength={6}
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
              placeholder="Re-enter new PIN"
              className="w-full bg-surface-input border border-white/10 focus:border-brand rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand/20 transition-all"
            />
          </div>
        </div>
      </Modal>

      {/* ── Add Employee Modal ── */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add New Employee"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleAddEmployee} disabled={adding}>
              {adding ? 'Saving...' : 'Add Employee'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {state.domains.length > 0 && (
            <Select
              label="Select Domain *"
              value={newEmpDomain || state.domains[0]?.id}
              onChange={(e) => setNewEmpDomain(e.target.value)}
            >
              {state.domains.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </Select>
          )}

          <Input
            label="Full Name *"
            value={newEmpName}
            onChange={(e) => setNewEmpName(e.target.value)}
            placeholder="e.g. John Doe"
          />

          <Select
            label="Role *"
            value={newEmpRole}
            onChange={(e) => setNewEmpRole(e.target.value)}
          >
            <option value="Admin">Admin</option>
            <option value="Cashier">Cashier</option>
          </Select>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
              PIN (4–6 digits) *
            </label>
            <div className="relative">
              <input
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={6}
                value={newEmpPin}
                onChange={(e) => setNewEmpPin(e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 1234"
                className="w-full bg-surface-input border border-white/10 focus:border-brand rounded-xl px-4 py-2.5 pr-10 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand/20 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPin((v) => !v)}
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
              value={newEmpConfirmPin}
              onChange={(e) => setNewEmpConfirmPin(e.target.value.replace(/\D/g, ''))}
              placeholder="Re-enter PIN"
              className="w-full bg-surface-input border border-white/10 focus:border-brand rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand/20 transition-all"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
