# ApexPOS — Deployment

Production setup uses MySQL for all data. The frontend has no bundled sample data.

## 1. Database

Import the empty schema:

```bash
mysql -u root -p < database/apexpos.sql
```

## 2. API server

```bash
cd server
cp .env.example .env
```

Set required values in `server/.env`:

| Variable | Description |
|----------|-------------|
| `DB_*` | MySQL connection |
| `SUPERADMIN_USERNAME` | Platform super admin login |
| `SUPERADMIN_PASSWORD` | Strong password (required) |

Optional — bootstrap your first tenant on seed:

| Variable | Description |
|----------|-------------|
| `INITIAL_DOMAIN_NAME` | Business name |
| `INITIAL_DOMAIN_CODE` | Short code (e.g. `STORE`) |
| `INITIAL_ADMIN_NAME` | First admin display name |
| `INITIAL_ADMIN_PIN` | 4-digit PIN for first admin |

```bash
npm install
npm run seed
npm start
```

## 3. Frontend

```bash
cd ..
cp .env.example .env
npm install
npm run build
```

Set `VITE_API_URL` to your API base URL (e.g. `https://api.yourdomain.com/api`).

Serve the `dist/` folder with any static host (nginx, Vercel, etc.) and proxy `/api` to the Node server.

## First-time setup flow

**With optional seed vars:** sign in as the initial admin (Staff tab) using the domain's first admin PIN.

**Without optional seed vars:**

1. Sign in as Super Admin
2. Create a domain
3. Manually insert the first admin employee in MySQL, or re-run seed with `INITIAL_*` vars set

After the first admin exists:

1. Admin signs in → adds branches, categories, products, employees
2. Admin sets the staff roster
3. Cashiers sign in (rostered for the day) → checkout

## Production checklist

- [ ] Strong `SUPERADMIN_PASSWORD` set
- [ ] MySQL user with least privilege (not root)
- [ ] `VITE_API_URL` points to production API
- [ ] API served over HTTPS
- [ ] CORS restricted to your frontend origin in `server/index.js` if needed
