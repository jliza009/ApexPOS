import { query } from '../db.js';

export async function loadBootstrap(domainId = null) {
  const domainRows = await query('SELECT id, name, code, active FROM domains ORDER BY name');
  const domains = domainRows.map((d) => ({ ...d, active: !!d.active }));
  const resolvedDomainId = domainId || domains.find((d) => d.active)?.id || null;

  if (!resolvedDomainId) {
    return {
      domainId: null,
      domains,
      company: null,
      branches: [],
      suppliers: [],
      categories: [],
      products: [],
      employees: [],
      roster: {},
      sales: [],
      transfers: [],
      goodsReceiving: [],
      adjustments: [],
      stocktakes: [],
      auditLog: [],
      inventory: {},
    };
  }

  domainId = resolvedDomainId;
  const [company] = await query('SELECT * FROM company WHERE domain_id = ? LIMIT 1', [domainId]);
  const branches = await query('SELECT id, name, address, contact, hours, active FROM branches WHERE domain_id = ?', [domainId]);
  const suppliers = await query('SELECT id, name, contact, phone, email, notes FROM suppliers WHERE domain_id = ?', [domainId]);
  const categories = await query('SELECT id, name, icon FROM categories WHERE domain_id = ?', [domainId]);
  const productRows = await query(
    `SELECT id, name, sku, barcode, category_id AS category, buy_price AS buyPrice, sell_price AS sellPrice, low_stock_threshold AS lowStockThreshold
     FROM products WHERE domain_id = ?`,
    [domainId]
  );
  const employeeRows = await query(
    `SELECT id, name, national_id AS nationalId, phone, email, role, assigned_branch_id AS assignedBranchId, active
     FROM employees WHERE domain_id = ? AND role IN ('Admin','Cashier')`,
    [domainId]
  );
  const rosterRows = await query(
    `SELECT re.roster_date AS rosterDate, re.employee_id AS employeeId,
            CASE WHEN re.is_off = 1 THEN 'OFF' ELSE re.branch_id END AS branchId
     FROM roster_entries re
     INNER JOIN employees e ON e.id = re.employee_id
     WHERE e.domain_id = ?`,
    [domainId]
  );
  const roster = {};
  for (const row of rosterRows) {
    const d = String(row.rosterDate).split('T')[0];
    if (!roster[d]) roster[d] = {};
    roster[d][row.employeeId] = row.branchId;
  }

  const invRows = await query(
    `SELECT i.branch_id AS branchId, i.product_id AS productId, i.qty
     FROM inventory i
     INNER JOIN branches b ON b.id = i.branch_id
     WHERE b.domain_id = ?`,
    [domainId]
  );
  const batchRows = await query(
    `SELECT ib.branch_id AS branchId, ib.product_id AS productId, ib.qty, ib.expiry_date AS expiryDate
     FROM inventory_batches ib
     INNER JOIN branches b ON b.id = ib.branch_id
     WHERE b.domain_id = ?`,
    [domainId]
  );
  const inventory = {};
  for (const row of invRows) {
    if (!inventory[row.branchId]) inventory[row.branchId] = {};
    inventory[row.branchId][row.productId] = { qty: row.qty, batches: [] };
  }
  for (const row of batchRows) {
    if (!inventory[row.branchId]) inventory[row.branchId] = {};
    if (!inventory[row.branchId][row.productId]) {
      inventory[row.branchId][row.productId] = { qty: 0, batches: [] };
    }
    inventory[row.branchId][row.productId].batches.push({
      qty: row.qty,
      expiryDate: row.expiryDate,
    });
  }

  const saleRows = await query(
    `SELECT s.id, s.ref, s.branch_id AS branchId, s.cashier_id AS cashierId, s.payment_method AS paymentMethod,
            s.tendered, s.status, s.void_reason AS voidReason, s.voided_by AS voidedBy, s.created_at AS createdAt
     FROM sales s
     INNER JOIN branches b ON b.id = s.branch_id
     WHERE b.domain_id = ?
     ORDER BY s.created_at DESC
     LIMIT 500`,
    [domainId]
  );
  const saleItemRows = await query(
    `SELECT si.sale_id AS saleId, si.product_id AS productId, si.qty, si.discount_pct AS discount
     FROM sale_items si
     INNER JOIN sales s ON s.id = si.sale_id
     INNER JOIN branches b ON b.id = s.branch_id
     WHERE b.domain_id = ?`,
    [domainId]
  );
  const itemsBySale = {};
  for (const row of saleItemRows) {
    if (!itemsBySale[row.saleId]) itemsBySale[row.saleId] = [];
    itemsBySale[row.saleId].push({
      productId: row.productId,
      qty: row.qty,
      discount: Number(row.discount),
    });
  }
  const sales = saleRows.map((s) => ({
    ...s,
    tendered: s.tendered != null ? Number(s.tendered) : null,
    createdAt: new Date(s.createdAt).toISOString(),
    items: itemsBySale[s.id] || [],
  }));

  const transfers = await query(
    `SELECT t.id, t.from_branch AS fromBranch, t.to_branch AS toBranch, t.product_id AS productId, t.qty,
            t.initiated_by AS initiatedBy, t.confirmed_by AS confirmedBy, t.status,
            t.created_at AS createdAt, t.confirmed_at AS confirmedAt
     FROM transfer_records t
     INNER JOIN branches b ON b.id = t.from_branch
     WHERE b.domain_id = ?
     ORDER BY t.created_at DESC`,
    [domainId]
  );

  const grRows = await query(
    `SELECT gr.id, gr.branch_id AS branchId, gr.supplier_id AS supplierId, gr.received_by AS receivedBy, gr.created_at AS createdAt
     FROM goods_receiving gr
     INNER JOIN branches b ON b.id = gr.branch_id
     WHERE b.domain_id = ?
     ORDER BY gr.created_at DESC`,
    [domainId]
  );
  const grItems = await query(
    `SELECT gri.receiving_id AS receivingId, gri.product_id AS productId, gri.qty, gri.buy_price AS buyPrice, gri.expiry_date AS expiryDate
     FROM goods_receiving_items gri
     INNER JOIN goods_receiving gr ON gr.id = gri.receiving_id
     INNER JOIN branches b ON b.id = gr.branch_id
     WHERE b.domain_id = ?`,
    [domainId]
  );
  const grItemMap = {};
  for (const row of grItems) {
    if (!grItemMap[row.receivingId]) grItemMap[row.receivingId] = [];
    grItemMap[row.receivingId].push({
      productId: row.productId,
      qty: row.qty,
      buyPrice: Number(row.buyPrice),
      expiryDate: row.expiryDate,
    });
  }
  const goodsReceiving = grRows.map((g) => ({
    ...g,
    createdAt: new Date(g.createdAt).toISOString(),
    items: grItemMap[g.id] || [],
  }));

  const adjustments = await query(
    `SELECT a.id, a.branch_id AS branchId, a.product_id AS productId, a.qty_change AS qtyChange,
            a.reason, a.user_id AS userId, a.created_at AS createdAt
     FROM adjustments a
     INNER JOIN branches b ON b.id = a.branch_id
     WHERE b.domain_id = ?
     ORDER BY a.created_at DESC`,
    [domainId]
  );

  const stkRows = await query(
    `SELECT st.id, st.branch_id AS branchId, st.submitted_by AS submittedBy, st.created_at AS createdAt
     FROM stocktakes st
     INNER JOIN branches b ON b.id = st.branch_id
     WHERE b.domain_id = ?
     ORDER BY st.created_at DESC`,
    [domainId]
  );
  const stkCounts = await query(
    `SELECT sc.stocktake_id AS stocktakeId, sc.product_id AS productId, sc.counted_qty AS countedQty
     FROM stocktake_counts sc
     INNER JOIN stocktakes st ON st.id = sc.stocktake_id
     INNER JOIN branches b ON b.id = st.branch_id
     WHERE b.domain_id = ?`,
    [domainId]
  );
  const countsMap = {};
  for (const row of stkCounts) {
    if (!countsMap[row.stocktakeId]) countsMap[row.stocktakeId] = {};
    countsMap[row.stocktakeId][row.productId] = row.countedQty;
  }
  const stocktakes = stkRows.map((s) => ({
    ...s,
    createdAt: new Date(s.createdAt).toISOString(),
    counts: countsMap[s.id] || {},
  }));

  const auditLog = await query(
    `SELECT id, timestamp, user_id AS userId, branch_id AS branchId, action, description
     FROM audit_log ORDER BY timestamp DESC LIMIT 200`
  ).then((rows) =>
    rows.map((r) => ({
      ...r,
      timestamp: new Date(r.timestamp).toISOString(),
    }))
  );

  return {
    domainId,
    domains,
    company: company
      ? {
          id: company.id,
          name: company.name,
          address: company.address,
          phone: company.phone,
          email: company.email,
          taxPin: company.tax_pin,
          businessReg: company.business_reg,
          currency: company.currency,
          expiryWarningDays: company.expiry_warning_days,
          logo: company.logo_url,
          createdAt: company.created_at,
        }
      : null,
    branches: branches.map((b) => ({ ...b, active: !!b.active })),
    suppliers,
    categories,
    products: productRows.map((p) => ({
      ...p,
      buyPrice: Number(p.buyPrice),
      sellPrice: Number(p.sellPrice),
      lowStockThreshold: Number(p.lowStockThreshold),
      barcode: p.barcode || null,
    })),
    employees: employeeRows.map((e) => ({ ...e, active: !!e.active })),
    roster,
    sales,
    transfers: transfers.map((t) => ({
      ...t,
      createdAt: new Date(t.createdAt).toISOString(),
      confirmedAt: t.confirmedAt ? new Date(t.confirmedAt).toISOString() : null,
    })),
    goodsReceiving,
    adjustments: adjustments.map((a) => ({
      ...a,
      createdAt: new Date(a.createdAt).toISOString(),
    })),
    stocktakes,
    auditLog,
    inventory,
  };
}

export async function computeStockholdingByBranch(domainId) {
  const rows = await query(
    `SELECT i.branch_id AS branchId, SUM(i.qty * p.buy_price) AS stockValue
     FROM inventory i
     INNER JOIN products p ON p.id = i.product_id
     INNER JOIN branches b ON b.id = i.branch_id
     WHERE b.domain_id = ?
     GROUP BY i.branch_id`,
    [domainId]
  );
  const map = {};
  for (const r of rows) map[r.branchId] = Number(r.stockValue) || 0;
  return map;
}

function periodKey(dateStr, period) {
  const d = new Date(dateStr + 'T12:00:00');
  if (period === 'daily') return dateStr;
  if (period === 'weekly') {
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const mon = new Date(d);
    mon.setDate(diff);
    return mon.toISOString().split('T')[0];
  }
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function periodLabel(key, period) {
  if (period === 'daily') return key;
  if (period === 'weekly') return `Week of ${key}`;
  const [y, m] = key.split('-');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[Number(m) - 1]} ${y}`;
}

export async function branchRevenueReport({ domainId, period, from, to }) {
  const branches = await query(
    'SELECT id, name FROM branches WHERE domain_id = ? AND active = 1',
    [domainId]
  );
  const stockholding = await computeStockholdingByBranch(domainId);

  const sales = await query(
    `SELECT s.branch_id AS branchId, DATE(s.created_at) AS saleDate, s.payment_method AS paymentMethod,
            si.product_id AS productId, si.qty, si.discount_pct AS discount, p.sell_price AS sellPrice, s.status
     FROM sales s
     INNER JOIN sale_items si ON si.sale_id = s.id
     INNER JOIN products p ON p.id = si.product_id
     INNER JOIN branches b ON b.id = s.branch_id
     WHERE b.domain_id = ? AND DATE(s.created_at) BETWEEN ? AND ?`,
    [domainId, from, to]
  );

  const periods = {};
  for (const row of sales) {
    if (row.status === 'Voided') continue;
    const pk = periodKey(String(row.saleDate).split('T')[0], period);
    if (!periods[pk]) periods[pk] = {};
    if (!periods[pk][row.branchId]) {
      periods[pk][row.branchId] = { cash: 0, mpesa: 0, pdq: 0, total: 0 };
    }
    const line = Number(row.sellPrice) * row.qty * (1 - Number(row.discount) / 100);
    const bucket = periods[pk][row.branchId];
    bucket.total += line;
    if (row.paymentMethod === 'Cash') bucket.cash += line;
    else if (row.paymentMethod === 'M-Pesa') bucket.mpesa += line;
    else if (row.paymentMethod === 'PDQ') bucket.pdq += line;
  }

  const sections = Object.keys(periods)
    .sort()
    .map((pk) => {
      const rows = branches.map((b) => {
        const s = periods[pk][b.id] || { cash: 0, mpesa: 0, pdq: 0, total: 0 };
        const hold = stockholding[b.id] || 0;
        const conversion = hold > 0 ? (s.total / hold) * 100 : 0;
        return {
          branchId: b.id,
          branch: b.name,
          stockholding: hold,
          stockConversionRate: conversion,
          cash: s.cash,
          mpesa: s.mpesa,
          pdq: s.pdq,
          totalSales: s.total,
        };
      });
      const totals = rows.reduce(
        (acc, r) => ({
          stockholding: acc.stockholding + r.stockholding,
          cash: acc.cash + r.cash,
          mpesa: acc.mpesa + r.mpesa,
          pdq: acc.pdq + r.pdq,
          totalSales: acc.totalSales + r.totalSales,
        }),
        { stockholding: 0, cash: 0, mpesa: 0, pdq: 0, totalSales: 0 }
      );
      totals.stockConversionRate =
        totals.stockholding > 0 ? (totals.totalSales / totals.stockholding) * 100 : 0;
      return {
        periodKey: pk,
        periodLabel: periodLabel(pk, period),
        rows,
        totals,
      };
    });

  return { period, from, to, sections };
}
