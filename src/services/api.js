const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText || 'Request failed');
  return data;
}

export const api = {
  health: () => request('/health'),
  bootstrap: (domainId = null) => {
    const q = domainId ? `?domainId=${encodeURIComponent(domainId)}` : '';
    return request(`/bootstrap${q}`);
  },
  loginSuperAdmin: (username, password) =>
    request('/auth/superadmin', { method: 'POST', body: JSON.stringify({ username, password }) }),
  loginStaff: (employeeId, pin, domainId) =>
    request('/auth/staff', { method: 'POST', body: JSON.stringify({ employeeId, pin, domainId }) }),
  sync: (type, payload, domainId) =>
    request('/sync', { method: 'POST', body: JSON.stringify({ type, payload, domainId }) }),
  branchRevenueReport: (params) => {
    const q = new URLSearchParams(params).toString();
    return request(`/reports/branch-revenue?${q}`);
  },
  listDomains: () => request('/domains'),
  createDomain: (name, code) =>
    request('/domains', { method: 'POST', body: JSON.stringify({ name, code }) }),
  updateDomain: (id, body) =>
    request(`/domains/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  createEmployee: (domainId, employee) =>
    request('/sync', { method: 'POST', body: JSON.stringify({ type: 'ADD_EMPLOYEE', payload: employee, domainId }) }),
  getSuperAdminEmployees: () => request('/superadmin/employees'),
  resetEmployeePin: (employeeId, newPin) =>
    request('/superadmin/reset-pin', { method: 'POST', body: JSON.stringify({ employeeId, newPin }) }),
};

export const SYNC_ACTIONS = new Set([
  'UPDATE_COMPANY',
  'ADD_BRANCH',
  'UPDATE_BRANCH',
  'ADD_EMPLOYEE',
  'UPDATE_EMPLOYEE',
  'ADD_SUPPLIER',
  'UPDATE_SUPPLIER',
  'ADD_CATEGORY',
  'UPDATE_CATEGORY',
  'ADD_PRODUCT',
  'UPDATE_PRODUCT',
  'SET_ROSTER_CELL',
  'ADD_SALE',
  'DEDUCT_INVENTORY',
  'UPDATE_INVENTORY',
  'ADD_RECEIVING',
  'ADD_TRANSFER',
  'CONFIRM_TRANSFER',
  'ADD_STOCKTAKE',
  'LOG_AUDIT',
]);
