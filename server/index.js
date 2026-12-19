import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import pool, { query } from './db.js';
import { loadBootstrap, branchRevenueReport } from './lib/bootstrap.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', async (_req, res) => {
  try {
    await query('SELECT 1');
    res.json({ ok: true, database: 'connected' });
  } catch (e) {
    res.status(503).json({ ok: false, error: e.message });
  }
});

app.get('/api/bootstrap', async (req, res) => {
  try {
    const domainId = req.query.domainId || null;
    const data = await loadBootstrap(domainId);
    res.json(data);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/auth/superadmin', async (req, res) => {
  try {
    const { username, password } = req.body;
    const [row] = await query(
      'SELECT * FROM super_admins WHERE username = ? AND active = 1 LIMIT 1',
      [username]
    );
    if (!row) return res.status(401).json({ error: 'Invalid credentials' });
    const ok = await bcrypt.compare(password, row.password_hash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
    res.json({
      session: {
        employeeId: row.id,
        name: row.full_name,
        role: 'SuperAdmin',
        branchId: null,
        domainId: null,
        loginTime: new Date().toISOString(),
      },
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/auth/staff', async (req, res) => {
  try {
    const { employeeId, pin, domainId } = req.body;
    if (!domainId) return res.status(400).json({ error: 'Domain is required' });
    const [emp] = await query(
      `SELECT * FROM employees WHERE id = ? AND domain_id = ? AND active = 1 LIMIT 1`,
      [employeeId, domainId]
    );
    if (!emp) return res.status(401).json({ error: 'Invalid employee or PIN' });
    const ok = await bcrypt.compare(String(pin), emp.pin_hash);
    if (!ok) return res.status(401).json({ error: 'Invalid employee or PIN' });

    let branchId = null;
    if (emp.role === 'Cashier') {
      const today = new Date().toISOString().split('T')[0];
      const [roster] = await query(
        'SELECT branch_id, is_off FROM roster_entries WHERE roster_date = ? AND employee_id = ?',
        [today, employeeId]
      );
      if (!roster) {
        return res.status(403).json({ error: 'Not rostered for today — contact your admin' });
      }
      if (roster.is_off) {
        return res.status(403).json({ error: 'Marked as day off today' });
      }
      branchId = roster.branch_id;
      if (emp.assigned_branch_id && emp.assigned_branch_id !== branchId) {
        return res.status(403).json({ error: 'You are not assigned to this store today' });
      }
    }

    res.json({
      session: {
        employeeId: emp.id,
        name: emp.name,
        role: emp.role,
        branchId,
        domainId: emp.domain_id,
        loginTime: new Date().toISOString(),
      },
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/domains', async (_req, res) => {
  const domains = await query('SELECT id, name, code, active FROM domains ORDER BY name');
  res.json(domains.map((d) => ({ ...d, active: !!d.active })));
});

app.post('/api/domains', async (req, res) => {
  const { name, code } = req.body;
  if (!name || !code) return res.status(400).json({ error: 'Name and code required' });
  const id = 'dom_' + Date.now();
  await query('INSERT INTO domains (id, name, code, active) VALUES (?, ?, ?, 1)', [id, name, code.toUpperCase()]);
  await query(
    `INSERT INTO company (id, domain_id, name, currency, expiry_warning_days, created_at)
     VALUES (?, ?, ?, 'KSh', 30, CURDATE())`,
    ['comp_' + Date.now(), id, name]
  );
  res.json({ id, name, code: code.toUpperCase(), active: true });
});

app.patch('/api/domains/:id', async (req, res) => {
  const { active, name } = req.body;
  await query('UPDATE domains SET active = COALESCE(?, active), name = COALESCE(?, name) WHERE id = ?', [
    active === undefined ? null : active ? 1 : 0,
    name || null,
    req.params.id,
  ]);
  res.json({ ok: true });
});

app.get('/api/superadmin/employees', async (_req, res) => {
  try {
    const rows = await query(
      `SELECT e.id, e.domain_id AS domainId, e.name, e.national_id AS nationalId, e.phone, e.email,
              e.role, e.assigned_branch_id AS assignedBranchId, e.active, COALESCE(d.name, 'Default') AS domainName, b.name AS branchName
       FROM employees e
       LEFT JOIN domains d ON d.id = e.domain_id
       LEFT JOIN branches b ON b.id = e.assigned_branch_id
       ORDER BY e.name`
    );
    res.json(rows.map((r) => ({ ...r, active: !!r.active })));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/superadmin/reset-pin', async (req, res) => {
  try {
    const { employeeId, newPin } = req.body;
    if (!employeeId || !newPin || !/^\d{4,6}$/.test(String(newPin))) {
      return res.status(400).json({ error: 'Valid employee ID and 4–6 digit PIN required' });
    }
    const hash = await bcrypt.hash(String(newPin), 10);
    await query('UPDATE employees SET pin_hash = ? WHERE id = ?', [hash, employeeId]);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/reports/branch-revenue', async (req, res) => {
  try {
    const period = req.query.period || 'daily';
    const from = req.query.from || new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0];
    const to = req.query.to || new Date().toISOString().split('T')[0];
    const domainId = req.query.domainId || null;
    if (!domainId) return res.status(400).json({ error: 'domainId is required' });
    const report = await branchRevenueReport({ domainId, period, from, to });
    res.json(report);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/sync', async (req, res) => {
  const { type, payload, domainId } = req.body;
  if (!domainId) return res.status(400).json({ error: 'domainId is required' });
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    switch (type) {
      case 'UPDATE_COMPANY': {
        const c = payload;
        await conn.execute(
          `UPDATE company SET name=?, address=?, phone=?, email=?, tax_pin=?, business_reg=?, currency=?, expiry_warning_days=?, logo_url=? WHERE id=?`,
          [c.name, c.address, c.phone, c.email, c.taxPin, c.businessReg, c.currency, c.expiryWarningDays, c.logo || null, c.id]
        );
        break;
      }
      case 'ADD_BRANCH': {
        const b = payload;
        await conn.execute(
          'INSERT INTO branches (id, domain_id, name, address, contact, hours, active) VALUES (?,?,?,?,?,?,?)',
          [b.id, domainId, b.name, b.address, b.contact, b.hours, b.active ? 1 : 0]
        );
        break;
      }
      case 'UPDATE_BRANCH': {
        const b = payload;
        await conn.execute(
          'UPDATE branches SET name=?, address=?, contact=?, hours=?, active=? WHERE id=?',
          [b.name, b.address, b.contact, b.hours, b.active ? 1 : 0, b.id]
        );
        break;
      }
      case 'ADD_EMPLOYEE': {
        const e = payload;
        const hash = await bcrypt.hash(String(e.pin), 10);
        await conn.execute(
          `INSERT INTO employees (id, domain_id, name, national_id, phone, email, role, pin_hash, assigned_branch_id, active)
           VALUES (?,?,?,?,?,?,?,?,?,?)`,
          [e.id, domainId, e.name, e.nationalId, e.phone, e.email, e.role, hash, e.assignedBranchId || null, e.active ? 1 : 0]
        );
        break;
      }
      case 'UPDATE_EMPLOYEE': {
        const e = payload;
        if (e.pin) {
          const hash = await bcrypt.hash(String(e.pin), 10);
          await conn.execute(
            `UPDATE employees SET name=?, national_id=?, phone=?, email=?, role=?, pin_hash=?, assigned_branch_id=?, active=? WHERE id=?`,
            [e.name, e.nationalId, e.phone, e.email, e.role, hash, e.assignedBranchId || null, e.active ? 1 : 0, e.id]
          );
        } else {
          await conn.execute(
            `UPDATE employees SET name=?, national_id=?, phone=?, email=?, role=?, assigned_branch_id=?, active=? WHERE id=?`,
            [e.name, e.nationalId, e.phone, e.email, e.role, e.assignedBranchId || null, e.active ? 1 : 0, e.id]
          );
        }
        break;
      }
      case 'ADD_SUPPLIER': {
        const s = payload;
        await conn.execute(
          'INSERT INTO suppliers (id, domain_id, name, contact, phone, email, notes) VALUES (?,?,?,?,?,?,?)',
          [s.id, domainId, s.name, s.contact, s.phone, s.email, s.notes]
        );
        break;
      }
      case 'UPDATE_SUPPLIER': {
        const s = payload;
        await conn.execute(
          'UPDATE suppliers SET name=?, contact=?, phone=?, email=?, notes=? WHERE id=? AND domain_id=?',
          [s.name, s.contact, s.phone, s.email, s.notes, s.id, domainId]
        );
        break;
      }
      case 'ADD_CATEGORY': {
        const c = payload;
        await conn.execute(
          'INSERT INTO categories (id, domain_id, name, icon) VALUES (?,?,?,?)',
          [c.id, domainId, c.name, c.icon || null]
        );
        break;
      }
      case 'UPDATE_CATEGORY': {
        const c = payload;
        await conn.execute(
          'UPDATE categories SET name=?, icon=? WHERE id=? AND domain_id=?',
          [c.name, c.icon || null, c.id, domainId]
        );
        break;
      }
      case 'ADD_PRODUCT': {
        const p = payload;
        await conn.execute(
          `INSERT INTO products (id, domain_id, name, sku, barcode, category_id, buy_price, sell_price, low_stock_threshold)
           VALUES (?,?,?,?,?,?,?,?,?)`,
          [p.id, domainId, p.name, p.sku, p.barcode || null, p.category, p.buyPrice, p.sellPrice, p.lowStockThreshold]
        );
        break;
      }
      case 'UPDATE_PRODUCT': {
        const p = payload;
        await conn.execute(
          `UPDATE products SET name=?, sku=?, barcode=?, category_id=?, buy_price=?, sell_price=?, low_stock_threshold=? WHERE id=?`,
          [p.name, p.sku, p.barcode || null, p.category, p.buyPrice, p.sellPrice, p.lowStockThreshold, p.id]
        );
        break;
      }
      case 'SET_ROSTER_CELL': {
        const { date, empId, value } = payload;
        const isOff = value === 'OFF';
        await conn.execute(
          `INSERT INTO roster_entries (roster_date, employee_id, branch_id, is_off)
           VALUES (?,?,?,?)
           ON DUPLICATE KEY UPDATE branch_id=VALUES(branch_id), is_off=VALUES(is_off)`,
          [date, empId, isOff ? null : value, isOff ? 1 : 0]
        );
        break;
      }
      case 'ADD_SALE': {
        const s = payload;
        const method = s.paymentMethod === 'Card' ? 'PDQ' : s.paymentMethod;
        await conn.execute(
          `INSERT INTO sales (id, ref, branch_id, cashier_id, payment_method, tendered, status, created_at)
           VALUES (?,?,?,?,?,?,?,?)`,
          [s.id, s.ref, s.branchId, s.cashierId, method, s.tendered || null, s.status || 'Completed', s.createdAt.replace('Z', '').slice(0, 19).replace('T', ' ')]
        );
        for (const item of s.items) {
          await conn.execute(
            'INSERT INTO sale_items (sale_id, product_id, qty, discount_pct) VALUES (?,?,?,?)',
            [s.id, item.productId, item.qty, item.discount || 0]
          );
        }
        break;
      }
      case 'DEDUCT_INVENTORY': {
        for (const item of payload.items) {
          await conn.execute(
            'UPDATE inventory SET qty = GREATEST(0, qty - ?) WHERE branch_id=? AND product_id=?',
            [item.qty, item.branchId, item.productId]
          );
        }
        break;
      }
      case 'UPDATE_INVENTORY': {
        const { branchId, productId, qty, batches } = payload;
        await conn.execute(
          'INSERT INTO inventory (branch_id, product_id, qty) VALUES (?,?,?) ON DUPLICATE KEY UPDATE qty=VALUES(qty)',
          [branchId, productId, qty]
        );
        await conn.execute('DELETE FROM inventory_batches WHERE branch_id=? AND product_id=?', [branchId, productId]);
        for (const b of batches || []) {
          await conn.execute(
            'INSERT INTO inventory_batches (branch_id, product_id, qty, expiry_date) VALUES (?,?,?,?)',
            [branchId, productId, b.qty, b.expiryDate]
          );
        }
        break;
      }
      case 'ADD_RECEIVING': {
        const gr = payload;
        await conn.execute(
          'INSERT INTO goods_receiving (id, branch_id, supplier_id, received_by, created_at) VALUES (?,?,?,?,?)',
          [gr.id, gr.branchId, gr.supplierId, gr.receivedBy, gr.createdAt.replace('Z', '').slice(0, 19).replace('T', ' ')]
        );
        for (const item of gr.items) {
          await conn.execute(
            'INSERT INTO goods_receiving_items (receiving_id, product_id, qty, buy_price, expiry_date) VALUES (?,?,?,?,?)',
            [gr.id, item.productId, item.qty, item.buyPrice, item.expiryDate]
          );
        }
        break;
      }
      case 'ADD_TRANSFER': {
        const t = payload;
        await conn.execute(
          `INSERT INTO transfer_records
             (id, from_branch, to_branch, product_id, qty, initiated_by, confirmed_by, status, created_at, confirmed_at)
           VALUES (?,?,?,?,?,?,?,?,?,?)`,
          [
            t.id,
            t.fromBranch,
            t.toBranch,
            t.productId,
            t.qty,
            t.initiatedBy,
            t.confirmedBy || null,
            t.status,
            t.createdAt.replace('Z', '').slice(0, 19).replace('T', ' '),
            t.confirmedAt ? t.confirmedAt.replace('Z', '').slice(0, 19).replace('T', ' ') : null,
          ]
        );
        break;
      }
      case 'CONFIRM_TRANSFER': {
        const t = payload;
        await conn.execute(
          `UPDATE transfer_records
           SET status='Confirmed', confirmed_by=?, confirmed_at=?
           WHERE id=? AND status='Pending'`,
          [t.by, t.at.replace('Z', '').slice(0, 19).replace('T', ' '), t.id]
        );
        break;
      }
      case 'ADD_STOCKTAKE': {
        const stocktake = payload;
        await conn.execute(
          'INSERT INTO stocktakes (id, branch_id, submitted_by, created_at) VALUES (?,?,?,?)',
          [
            stocktake.id,
            stocktake.branchId,
            stocktake.submittedBy,
            stocktake.createdAt.replace('Z', '').slice(0, 19).replace('T', ' '),
          ]
        );
        for (const [productId, countedQty] of Object.entries(stocktake.counts)) {
          await conn.execute(
            'INSERT INTO stocktake_counts (stocktake_id, product_id, counted_qty) VALUES (?,?,?)',
            [stocktake.id, productId, countedQty]
          );
        }
        break;
      }
      case 'LOG_AUDIT': {
        const a = payload;
        await conn.execute(
          'INSERT INTO audit_log (id, timestamp, user_id, branch_id, action, description) VALUES (?,?,?,?,?,?)',
          [a.id, a.timestamp.replace('Z', '').slice(0, 19).replace('T', ' '), a.userId, a.branchId, a.action, a.description]
        );
        break;
      }
      default:
        break;
    }

    await conn.commit();
    res.json({ ok: true });
  } catch (e) {
    await conn.rollback();
    console.error('Sync error', type, e);
    res.status(500).json({ error: e.message });
  } finally {
    conn.release();
  }
});

const port = Number(process.env.PORT || 3001);

app.get("/", (req, res) => {
  res.json({
    message: "ApexPOS API is running successfully",
    status: "OK"
  });
});

app.listen(port, "0.0.0.0", () => {
  console.log(`ApexPOS API listening on port ${port}`);
});