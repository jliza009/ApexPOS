import pool, { query } from './db.js';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

async function seedSuperAdmin() {
  const username = process.env.SUPERADMIN_USERNAME;
  const password = process.env.SUPERADMIN_PASSWORD;
  const fullName = process.env.SUPERADMIN_NAME || 'Super Admin';

  if (!username || !password) {
    console.error('SUPERADMIN_USERNAME and SUPERADMIN_PASSWORD are required in server/.env');
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, 10);
  await query(
    `INSERT INTO super_admins (id, username, password_hash, full_name, active)
     VALUES ('sa_001', ?, ?, ?, 1)
     ON DUPLICATE KEY UPDATE username = VALUES(username), password_hash = VALUES(password_hash), full_name = VALUES(full_name)`,
    [username, hash, fullName]
  );
  console.log(`Super admin ready: ${username}`);
}

async function seedInitialTenant() {
  const domainName = process.env.INITIAL_DOMAIN_NAME;
  const domainCode = process.env.INITIAL_DOMAIN_CODE;
  const adminName = process.env.INITIAL_ADMIN_NAME;
  const adminPin = process.env.INITIAL_ADMIN_PIN;

  if (!domainName || !domainCode || !adminName || !adminPin) {
    console.log('Skipping initial tenant — set INITIAL_DOMAIN_NAME, INITIAL_DOMAIN_CODE, INITIAL_ADMIN_NAME, INITIAL_ADMIN_PIN to bootstrap one.');
    return;
  }

  const [existing] = await query('SELECT id FROM domains WHERE code = ? LIMIT 1', [domainCode.toUpperCase()]);
  if (existing) {
    console.log(`Domain ${domainCode} already exists — skipping initial tenant.`);
    return;
  }

  const domainId = 'dom_' + Date.now();
  const companyId = 'comp_' + Date.now();
  const adminId = 'emp_' + Date.now();
  const pinHash = await bcrypt.hash(String(adminPin), 10);

  await query('INSERT INTO domains (id, name, code, active) VALUES (?, ?, ?, 1)', [domainId, domainName, domainCode.toUpperCase()]);
  await query(
    `INSERT INTO company (id, domain_id, name, currency, expiry_warning_days, created_at)
     VALUES (?, ?, ?, 'KSh', 30, CURDATE())`,
    [companyId, domainId, domainName]
  );
  await query(
    `INSERT INTO employees (id, domain_id, name, role, pin_hash, active)
     VALUES (?, ?, ?, 'Admin', ?, 1)`,
    [adminId, domainId, adminName, pinHash]
  );

  console.log(`Initial domain "${domainName}" created with admin "${adminName}".`);
}

async function main() {
  await seedSuperAdmin();
  await seedInitialTenant();
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
