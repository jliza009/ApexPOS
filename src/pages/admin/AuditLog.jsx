// src/pages/admin/AuditLog.jsx
import { useState, useMemo } from 'react';
import { Download } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import DataTable, { TableToolbar, Th, Td, Tr, TableEmpty } from '../../components/ui/Table';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { Select } from '../../components/ui/Input';
import { getEmployee, getBranch, fmtDateTime, initials, daysFromNow } from '../../data/helpers';

const ACTION_COLORS = {
  LOGIN:'brand', LOGOUT:'muted', SALE:'green', VOID_SALE:'red',
  PRICE_CHANGE:'amber', PRODUCT_CREATE:'brand', PRODUCT_EDIT:'muted',
  ADJUSTMENT:'amber', GOODS_RECEIVE:'green', TRANSFER_INIT:'amber',
  TRANSFER_CONFIRM:'green', ROSTER_CHANGE:'brand', EMPLOYEE_CREATE:'brand',
  OFFLINE_SYNC:'muted', STOCKTAKE:'brand', BRANCH_CREATE:'brand',
  BRANCH_EDIT:'muted', BRANCH_DELETE:'red', SUPPLIER_CREATE:'brand',
  SUPPLIER_EDIT:'muted', CATEGORY_EDIT:'muted',
};

export default function AuditLog() {
  const { state } = useApp();
  const { auditLog, employees, branches } = state;

  const [branchFilter, setBranchFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [fromDate, setFromDate] = useState(daysFromNow(-7));
  const [toDate, setToDate] = useState(daysFromNow(0));

  const actionTypes = useMemo(() => [...new Set(auditLog.map(a => a.action))].sort(), [auditLog]);

  const filtered = useMemo(() => auditLog.filter(a => {
    const d = a.timestamp.split('T')[0];
    if (branchFilter && a.branchId !== branchFilter) return false;
    if (typeFilter && a.action !== typeFilter) return false;
    if (fromDate && d < fromDate) return false;
    if (toDate && d > toDate) return false;
    return true;
  }), [auditLog, branchFilter, typeFilter, fromDate, toDate]);

  const exportCSV = () => {
    const rows = [['Timestamp','User','Branch','Action','Description'], ...filtered.map(a => [
      a.timestamp, getEmployee(a.userId, employees)?.name || a.userId,
      getBranch(a.branchId, branches)?.name || '', a.action, a.description,
    ])];
    const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    Object.assign(document.createElement('a'), { href: url, download: 'audit_log.csv' }).click();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div><h1 className="text-2xl font-bold text-slate-100">Audit Log</h1><p className="text-sm text-slate-500 mt-0.5">Complete record of all system events</p></div>
        <Button variant="secondary" onClick={exportCSV}><Download size={15} /> Export CSV</Button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <Select value={branchFilter} onChange={e => setBranchFilter(e.target.value)}>
          <option value="">All Branches</option>
          {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
        </Select>
        <Select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
          <option value="">All Action Types</option>
          {actionTypes.map(t => <option key={t} value={t}>{t}</option>)}
        </Select>
        <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)}
          className="bg-surface-input border border-white/8 rounded-lg px-3 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-brand" />
        <input type="date" value={toDate} onChange={e => setToDate(e.target.value)}
          className="bg-surface-input border border-white/8 rounded-lg px-3 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-brand" />
      </div>

      <DataTable>
        <TableToolbar>
          <span className="text-xs text-slate-500">{filtered.length} events</span>
        </TableToolbar>
        <table className="w-full">
          <thead><tr><Th>Timestamp</Th><Th>User</Th><Th>Branch</Th><Th>Action</Th><Th>Description</Th></tr></thead>
          <tbody>
            {filtered.length === 0 ? <TableEmpty icon="📋" message="No audit entries match your filters" /> : filtered.map(a => {
              const emp = getEmployee(a.userId, employees);
              const br = getBranch(a.branchId, branches);
              return (
                <Tr key={a.id}>
                  <Td><span className="text-xs whitespace-nowrap text-slate-400">{fmtDateTime(a.timestamp)}</span></Td>
                  <Td>
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-brand to-indigo-500 flex items-center justify-center text-[9px] font-bold text-white shrink-0">
                        {initials(emp?.name || 'SY')}
                      </div>
                      <span className="text-sm">{emp?.name || a.userId}</span>
                    </div>
                  </Td>
                  <Td>{br ? <Badge variant="muted">{br.name}</Badge> : <span className="text-slate-600">—</span>}</Td>
                  <Td><Badge variant={ACTION_COLORS[a.action] || 'muted'}>{a.action}</Badge></Td>
                  <Td className="text-slate-400 text-xs max-w-xs">{a.description}</Td>
                </Tr>
              );
            })}
          </tbody>
        </table>
      </DataTable>
    </div>
  );
}
