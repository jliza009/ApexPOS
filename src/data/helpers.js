// ============================================================
// ApexPOS — Helper Functions
// ============================================================

export const fmt = (n) =>
  'KSh ' + Number(n).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-KE', { day: '2-digit', month: 'short', year: 'numeric' });

export const fmtDateTime = (d) =>
  new Date(d).toLocaleString('en-KE', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export const fmtDaysLeft = (dateStr) => {
  const d = Math.floor((new Date(dateStr) - new Date()) / 86400000);
  if (d < 0) return `Expired ${Math.abs(d)}d ago`;
  if (d === 0) return 'Expires today';
  return `${d}d left`;
};

export const initials = (name = '') =>
  name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

export const daysFromNow = (d) => {
  const dt = new Date();
  dt.setDate(dt.getDate() + d);
  return dt.toISOString().split('T')[0];
};

export const getDayLabel = (dateStr) => {
  const today = new Date().toISOString().split('T')[0];
  if (dateStr === today) return 'Today';
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const d = new Date(dateStr);
  return `${days[d.getDay()]} ${d.getDate()}`;
};

// ── Lookups ───────────────────────────────────────────────
export const getProduct  = (id, products = [])    => products.find((p) => p.id === id);
export const getBranch   = (id, branches = [])    => branches.find((b) => b.id === id);
export const getEmployee = (id, employees = [])  => employees.find((e) => e.id === id);
export const getCategory = (id, cats = [])      => cats.find((c) => c.id === id);

export const getInventory = (inv, branchId, productId) => {
  if (!inv[branchId]) return { qty: 0, batches: [] };
  return inv[branchId][productId] || { qty: 0, batches: [] };
};

// ── RAG Status ────────────────────────────────────────────
export const getRAGStatus = (inv, branchId, productId, products = [], expiryWarningDays = 30) => {
  const item = getInventory(inv, branchId, productId);
  const prod = getProduct(productId, products);
  if (!prod) return { stock: 'red', expiry: null };

  const threshold = prod.lowStockThreshold;
  let stockStatus = 'green';
  if (item.qty === 0) stockStatus = 'red';
  else if (item.qty <= threshold) stockStatus = 'red';
  else if (item.qty <= threshold * 1.5) stockStatus = 'amber';

  let expiryStatus = null;
  for (const batch of item.batches) {
    if (!batch.expiryDate) continue;
    const daysLeft = Math.floor((new Date(batch.expiryDate) - new Date()) / 86400000);
    if (daysLeft < 0) { expiryStatus = 'red'; break; }
    if (daysLeft <= expiryWarningDays) {
      expiryStatus = expiryStatus === 'red' ? 'red' : 'amber';
    }
  }
  return { stock: stockStatus, expiry: expiryStatus };
};

// ── Sale Totals ───────────────────────────────────────────
export const computeSaleTotals = (items, products = []) => {
  let subtotal = 0, totalDiscount = 0;
  for (const item of items) {
    const prod = getProduct(item.productId, products);
    if (!prod) continue;
    const lineTotal = prod.sellPrice * item.qty;
    const discAmt = lineTotal * ((item.discount || 0) / 100);
    subtotal += lineTotal;
    totalDiscount += discAmt;
  }
  return { subtotal, totalDiscount, grandTotal: subtotal - totalDiscount };
};

// ── Sales in range ────────────────────────────────────────
export const getSalesInRange = (sales, startDate, endDate, branchId = null) =>
  sales.filter((s) => {
    const d = s.createdAt.split('T')[0];
    const inRange = d >= startDate && d <= endDate;
    const inBranch = !branchId || s.branchId === branchId;
    return inRange && inBranch && s.status !== 'Voided';
  });

export const getSaleRevenue = (sale, products = []) =>
  computeSaleTotals(sale.items, products).grandTotal;

// ── Top products ─────────────────────────────────────────
export const getTopProducts = (sales, products = [], n = 5) => {
  const counts = {};
  for (const sale of sales) {
    for (const item of sale.items) {
      counts[item.productId] = (counts[item.productId] || 0) + item.qty;
    }
  }
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([id, qty]) => ({ product: getProduct(id, products), qty }));
};

// ── Expiry alerts count ───────────────────────────────────
export const getExpiryAlertCount = (inv, branches = [], products = [], expiryWarningDays = 30) => {
  let count = 0;
  const warnDate = daysFromNow(expiryWarningDays);
  for (const branch of branches.filter((b) => b.active)) {
    for (const prod of products) {
      const item = getInventory(inv, branch.id, prod.id);
      for (const batch of item.batches) {
        if (batch.expiryDate && batch.expiryDate <= warnDate) count++;
      }
    }
  }
  return count;
};

// ── Next TXN ref ─────────────────────────────────────────
export const nextTxnRef = (sales) => {
  const nums = sales.map((s) => parseInt(s.ref.replace('TXN-', '')) || 0);
  return 'TXN-' + (Math.max(...nums, 1000) + 1);
};

// ── Roster lookup ─────────────────────────────────────────
export const getTodayRoster = (roster, empId) => {
  const today = new Date().toISOString().split('T')[0];
  return roster[today]?.[empId] || null;
};

export const canLogin = (employees, roster, empId) => {
  const emp = getEmployee(empId, employees);
  if (!emp || !emp.active) return { ok: false, reason: 'Employee not found or inactive' };
  if (emp.role === 'Admin') return { ok: true, branchId: null };
  const branchId = getTodayRoster(roster, empId);
  if (!branchId) return { ok: false, reason: 'Not rostered for today' };
  if (branchId === 'OFF') return { ok: false, reason: 'Marked as day off today' };
  return { ok: true, branchId };
};
