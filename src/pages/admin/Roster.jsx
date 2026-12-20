// src/pages/admin/Roster.jsx
import { useApp } from '../../context/AppContext';
import { daysFromNow, getDayLabel, getBranch, initials } from '../../data/helpers';
import Card from '../../components/ui/Card';

export default function Roster() {
  const { state, dispatch, logAudit, showToast } = useApp();
  const { employees, branches, roster } = state;

  const today = new Date().toISOString().split('T')[0];
  const days = Array.from({ length: 8 }, (_, i) => daysFromNow(i - 1));
  const activeBranches = branches.filter(b => b.active);

  const handleAssignmentChange = (empId, date, val) => {
    const value = val === '' ? undefined : val;
    dispatch({ type: 'SET_ROSTER_CELL', payload: { date, empId, value } });
    const br = value && value !== 'OFF' ? getBranch(value, branches)?.name : value === 'OFF' ? 'OFF' : 'Unassigned';
    logAudit('ROSTER_CHANGE', `Roster: ${employees.find(e=>e.id===empId)?.name} on ${date} → ${br}`);
    showToast(`Updated: ${employees.find(e=>e.id===empId)?.name.split(' ')[0]} → ${br || 'Unassigned'}`, 'success', 1500);
  };

  const getChipStyle = (assignment) => {
    if (!assignment) return 'text-slate-400 bg-surface-input border-white/10';
    if (assignment === 'OFF') return 'text-slate-500 bg-surface border-white/10';
    return 'text-brand bg-brand/10 border-brand/30';
  };

  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-500">Schedule employees to branches — controls cashier login access</p>

      <div className="flex items-center gap-2.5 bg-brand/10 border border-brand/20 rounded-2xl px-5 py-3 text-sm text-brand shadow-button-sm">
        <span>🔑</span>
        <span><strong>Access Control:</strong> Cashiers can only log in to their rostered branch today. Admins are never restricted.</span>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] border-collapse">
            <thead>
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider border-b border-white/7 min-w-[160px]">Employee</th>
                {days.map(d => (
                  <th key={d} className={`px-3 py-3 text-center text-xs font-semibold uppercase tracking-wider border-b border-white/7 min-w-[90px] ${d === today ? 'text-brand bg-brand/5' : 'text-slate-500'}`}>
                    <div>{getDayLabel(d)}</div>
                    {d === today && <div className="text-[9px] font-bold text-brand mt-0.5">TODAY</div>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {employees.filter(e => e.active).map(emp => (
                <tr key={emp.id} className="border-b border-white/5">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-brand to-indigo-500 flex items-center justify-center text-[10px] font-bold text-white shrink-0">
                        {initials(emp.name)}
                      </div>
                      <div>
                        <div className="text-sm font-medium text-slate-200">{emp.name}</div>
                        <div className="text-[10px] text-slate-600">{emp.role}</div>
                      </div>
                    </div>
                  </td>
                  {days.map(d => {
                    const assignment = roster[d]?.[emp.id];
                    return (
                      <td key={d} className="px-2 py-3 text-center">
                        <select
                          value={assignment || ''}
                          onChange={e => handleAssignmentChange(emp.id, d, e.target.value)}
                          className={`px-2 py-1 rounded-xl text-xs font-semibold bg-surface-card border focus:outline-none focus:border-brand cursor-pointer w-[110px] ${getChipStyle(assignment)}`}
                        >
                          <option value="" className="bg-surface-card text-slate-400">Unassigned</option>
                          {activeBranches.map(b => (
                            <option key={b.id} value={b.id} className="bg-surface-card text-slate-100">
                              {b.name.split(' ')[0]}
                            </option>
                          ))}
                          <option value="OFF" className="bg-surface-card text-slate-400">OFF</option>
                        </select>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-3 border-t border-white/7 text-xs text-slate-600">
          💡 Select a branch assignment or 'OFF' from the dropdown list.
        </div>
      </Card>
    </div>
  );
}
