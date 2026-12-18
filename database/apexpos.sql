-- ApexPOS — MySQL schema for XAMPP
-- Import via phpMyAdmin or: mysql -u root < database/apexpos.sql

CREATE DATABASE IF NOT EXISTS apexpos CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE apexpos;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS sale_items;
DROP TABLE IF EXISTS sales;
DROP TABLE IF EXISTS goods_receiving_items;
DROP TABLE IF EXISTS goods_receiving;
DROP TABLE IF EXISTS inventory_batches;
DROP TABLE IF EXISTS inventory;
DROP TABLE IF EXISTS transfer_records;
DROP TABLE IF EXISTS adjustments;
DROP TABLE IF EXISTS stocktake_counts;
DROP TABLE IF EXISTS stocktakes;
DROP TABLE IF EXISTS roster_entries;
DROP TABLE IF EXISTS audit_log;
DROP TABLE IF EXISTS employees;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS suppliers;
DROP TABLE IF EXISTS branches;
DROP TABLE IF EXISTS company;
DROP TABLE IF EXISTS domains;
DROP TABLE IF EXISTS super_admins;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE domains (
  id VARCHAR(32) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  code VARCHAR(32) NOT NULL UNIQUE,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE super_admins (
  id VARCHAR(32) PRIMARY KEY,
  username VARCHAR(64) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE company (
  id VARCHAR(32) PRIMARY KEY,
  domain_id VARCHAR(32) NULL,
  name VARCHAR(120) NOT NULL,
  address VARCHAR(255) NULL,
  phone VARCHAR(40) NULL,
  email VARCHAR(120) NULL,
  tax_pin VARCHAR(40) NULL,
  business_reg VARCHAR(80) NULL,
  currency VARCHAR(10) NOT NULL DEFAULT 'KSh',
  expiry_warning_days INT NOT NULL DEFAULT 30,
  logo_url TEXT NULL,
  created_at DATE NULL,
  FOREIGN KEY (domain_id) REFERENCES domains(id) ON DELETE SET NULL
);

CREATE TABLE branches (
  id VARCHAR(32) PRIMARY KEY,
  domain_id VARCHAR(32) NOT NULL,
  name VARCHAR(120) NOT NULL,
  address VARCHAR(255) NULL,
  contact VARCHAR(40) NULL,
  hours VARCHAR(40) NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  FOREIGN KEY (domain_id) REFERENCES domains(id) ON DELETE CASCADE
);

CREATE TABLE suppliers (
  id VARCHAR(32) PRIMARY KEY,
  domain_id VARCHAR(32) NOT NULL,
  name VARCHAR(120) NOT NULL,
  contact VARCHAR(120) NULL,
  phone VARCHAR(40) NULL,
  email VARCHAR(120) NULL,
  notes TEXT NULL,
  FOREIGN KEY (domain_id) REFERENCES domains(id) ON DELETE CASCADE
);

CREATE TABLE categories (
  id VARCHAR(32) PRIMARY KEY,
  domain_id VARCHAR(32) NOT NULL,
  name VARCHAR(80) NOT NULL,
  icon VARCHAR(16) NULL,
  FOREIGN KEY (domain_id) REFERENCES domains(id) ON DELETE CASCADE
);

CREATE TABLE products (
  id VARCHAR(32) PRIMARY KEY,
  domain_id VARCHAR(32) NOT NULL,
  name VARCHAR(200) NOT NULL,
  sku VARCHAR(64) NOT NULL,
  barcode VARCHAR(64) NULL,
  category_id VARCHAR(32) NOT NULL,
  buy_price DECIMAL(12,2) NOT NULL DEFAULT 0,
  sell_price DECIMAL(12,2) NOT NULL DEFAULT 0,
  low_stock_threshold INT NOT NULL DEFAULT 10,
  UNIQUE KEY uq_domain_sku (domain_id, sku),
  FOREIGN KEY (domain_id) REFERENCES domains(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
);

CREATE TABLE employees (
  id VARCHAR(32) PRIMARY KEY,
  domain_id VARCHAR(32) NOT NULL,
  name VARCHAR(120) NOT NULL,
  national_id VARCHAR(32) NULL,
  phone VARCHAR(40) NULL,
  email VARCHAR(120) NULL,
  role ENUM('Admin','Cashier') NOT NULL DEFAULT 'Cashier',
  pin_hash VARCHAR(255) NOT NULL,
  assigned_branch_id VARCHAR(32) NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  FOREIGN KEY (domain_id) REFERENCES domains(id) ON DELETE CASCADE,
  FOREIGN KEY (assigned_branch_id) REFERENCES branches(id) ON DELETE SET NULL
);

CREATE TABLE roster_entries (
  roster_date DATE NOT NULL,
  employee_id VARCHAR(32) NOT NULL,
  branch_id VARCHAR(32) NULL,
  is_off TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (roster_date, employee_id),
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
  FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL
);

CREATE TABLE inventory (
  branch_id VARCHAR(32) NOT NULL,
  product_id VARCHAR(32) NOT NULL,
  qty INT NOT NULL DEFAULT 0,
  PRIMARY KEY (branch_id, product_id),
  FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE inventory_batches (
  id INT AUTO_INCREMENT PRIMARY KEY,
  branch_id VARCHAR(32) NOT NULL,
  product_id VARCHAR(32) NOT NULL,
  qty INT NOT NULL,
  expiry_date DATE NULL,
  FOREIGN KEY (branch_id, product_id) REFERENCES inventory(branch_id, product_id) ON DELETE CASCADE
);

CREATE TABLE sales (
  id VARCHAR(32) PRIMARY KEY,
  ref VARCHAR(32) NOT NULL,
  branch_id VARCHAR(32) NOT NULL,
  cashier_id VARCHAR(32) NOT NULL,
  payment_method ENUM('Cash','M-Pesa','PDQ') NOT NULL,
  tendered DECIMAL(12,2) NULL,
  status ENUM('Completed','Voided') NOT NULL DEFAULT 'Completed',
  void_reason TEXT NULL,
  voided_by VARCHAR(32) NULL,
  created_at DATETIME NOT NULL,
  FOREIGN KEY (branch_id) REFERENCES branches(id),
  FOREIGN KEY (cashier_id) REFERENCES employees(id)
);

CREATE TABLE sale_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sale_id VARCHAR(32) NOT NULL,
  product_id VARCHAR(32) NOT NULL,
  qty INT NOT NULL,
  discount_pct DECIMAL(5,2) NOT NULL DEFAULT 0,
  FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE transfer_records (
  id VARCHAR(32) PRIMARY KEY,
  from_branch VARCHAR(32) NOT NULL,
  to_branch VARCHAR(32) NOT NULL,
  product_id VARCHAR(32) NOT NULL,
  qty INT NOT NULL,
  initiated_by VARCHAR(32) NOT NULL,
  confirmed_by VARCHAR(32) NULL,
  status ENUM('Pending','Confirmed') NOT NULL DEFAULT 'Pending',
  created_at DATETIME NOT NULL,
  confirmed_at DATETIME NULL,
  FOREIGN KEY (from_branch) REFERENCES branches(id),
  FOREIGN KEY (to_branch) REFERENCES branches(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE goods_receiving (
  id VARCHAR(32) PRIMARY KEY,
  branch_id VARCHAR(32) NOT NULL,
  supplier_id VARCHAR(32) NOT NULL,
  received_by VARCHAR(32) NOT NULL,
  created_at DATETIME NOT NULL,
  FOREIGN KEY (branch_id) REFERENCES branches(id),
  FOREIGN KEY (supplier_id) REFERENCES suppliers(id),
  FOREIGN KEY (received_by) REFERENCES employees(id)
);

CREATE TABLE goods_receiving_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  receiving_id VARCHAR(32) NOT NULL,
  product_id VARCHAR(32) NOT NULL,
  qty INT NOT NULL,
  buy_price DECIMAL(12,2) NOT NULL,
  expiry_date DATE NOT NULL,
  FOREIGN KEY (receiving_id) REFERENCES goods_receiving(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE adjustments (
  id VARCHAR(32) PRIMARY KEY,
  branch_id VARCHAR(32) NOT NULL,
  product_id VARCHAR(32) NOT NULL,
  qty_change INT NOT NULL,
  reason VARCHAR(255) NOT NULL,
  user_id VARCHAR(32) NOT NULL,
  created_at DATETIME NOT NULL,
  FOREIGN KEY (branch_id) REFERENCES branches(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE stocktakes (
  id VARCHAR(32) PRIMARY KEY,
  branch_id VARCHAR(32) NOT NULL,
  submitted_by VARCHAR(32) NOT NULL,
  created_at DATETIME NOT NULL,
  FOREIGN KEY (branch_id) REFERENCES branches(id),
  FOREIGN KEY (submitted_by) REFERENCES employees(id)
);

CREATE TABLE stocktake_counts (
  stocktake_id VARCHAR(32) NOT NULL,
  product_id VARCHAR(32) NOT NULL,
  counted_qty INT NOT NULL,
  PRIMARY KEY (stocktake_id, product_id),
  FOREIGN KEY (stocktake_id) REFERENCES stocktakes(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE audit_log (
  id VARCHAR(32) PRIMARY KEY,
  timestamp DATETIME NOT NULL,
  user_id VARCHAR(64) NOT NULL,
  branch_id VARCHAR(32) NULL,
  action VARCHAR(64) NOT NULL,
  description TEXT NOT NULL,
  FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL
);
