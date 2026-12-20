# ApexPOS

ApexPOS is a multi-branch point-of-sale and retail management system. It helps businesses process sales, manage products and stock across branches, coordinate staff, and monitor operations through dashboards and reports. A React web app works with a Node.js API and a MySQL database so business data is stored centrally and remains available across sign-ins.

## What it does

- **Point of sale:** Create sales, record payment methods, and print receipts with company details and logo.
- **Product and company management:** Maintain branches, products, categories, suppliers, prices, employees, and company settings.
- **Inventory operations:** Track stock by branch, receive goods, make and confirm stock transfers, perform stocktakes, and review stock movements.
- **Staff operations:** Assign employees to branches with a daily roster and review audit activity.
- **Reporting:** Review sales dashboards, branch revenue, stock movement, and variance reports.
- **Role-based access:** Staff sign in to their company with an employee account and PIN. Super Admins manage domains and employees across companies.
- **Light and dark themes:** Switch between themes in the app; the preference is saved in the browser.

## Technology

- Frontend: React, Vite, Tailwind CSS, React Router, and Recharts
- API: Node.js and Express
- Database: MySQL

## Requirements

- Node.js and npm
- MySQL
- MySQL command-line client or phpMyAdmin for importing the schema

## Local setup

### 1. Create the database

Import [`database/apexpos.sql`](database/apexpos.sql) into MySQL. The script creates the `apexpos` database and its tables.

> **Warning:** The schema script drops and recreates its tables. Importing it into a database with existing ApexPOS data will delete that data. Back up the database before re-importing.

From Command Prompt or Git Bash at the repository root:

```sh
mysql -u root -p < database/apexpos.sql
```

Alternatively, use phpMyAdmin's **Import** tab and select `database/apexpos.sql`.

### 2. Configure the API

In PowerShell, from the repository root:

```powershell
Copy-Item server\.env.example server\.env
```

Edit `server\.env` and set your MySQL connection values (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`). Set a strong `SUPERADMIN_USERNAME` and `SUPERADMIN_PASSWORD` before initializing the API.

Optionally, set all four `INITIAL_*` values in `server\.env` to create the first company domain and its admin during seeding:

- `INITIAL_DOMAIN_NAME`
- `INITIAL_DOMAIN_CODE`
- `INITIAL_ADMIN_NAME`
- `INITIAL_ADMIN_PIN`

### 3. Configure and install the frontend

The frontend defaults to `http://localhost:3001/api`. To override it, copy the example environment file and edit `VITE_API_URL`:

```powershell
Copy-Item .env.example .env.local
```

Install dependencies and initialize the Super Admin account:

```powershell
npm install
npm --prefix server install
npm --prefix server run seed
```

The seed command creates or updates the Super Admin using the values in `server\.env`. Optional initial company setup is skipped unless all four `INITIAL_*` values are set. Keep environment files private; they are excluded from Git.

### 4. Run the application

Start the API and frontend in separate terminals from the repository root:

```powershell
npm run dev:server
```

```powershell
npm run dev
```

Open the frontend URL printed by Vite (normally `http://localhost:5173`). The API health endpoint is `http://localhost:3001/api/health`; it reports whether the database connection is available.

Cashiers must be rostered for the current day and assigned a branch before they can sign in. Admins can manage the roster and company data from the app.

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run dev:server` | Start the API server |
| `npm run build` | Create the production frontend in `dist/` |
| `npm run preview` | Preview the production frontend locally |
| `npm run lint` | Run Oxlint |
| `npm --prefix server run seed` | Create/update the Super Admin and optionally initialize a company |

## Production notes

Build and host the frontend `dist/` directory, and deploy the API and MySQL database separately. Set `VITE_API_URL` to the production API URL, serve the API over HTTPS, restrict CORS to the frontend origin, and use a least-privilege MySQL account. See [`database/README.md`](database/README.md) for the database and deployment checklist.
