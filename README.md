# KilimoLink

Cross-border grain marketplace — Tanzania to Nairobi

---

## Features

| Feature | Status |
|---------|--------|
| JWT authentication (register, login, refresh, logout) | ✅ |
| Role-based access (supplier, buyer, admin) | ✅ |
| Supplier product listing (14-field commodity upload) | ✅ |
| QC/approval workflow (admin review before marketplace) | ✅ |
| Marketplace with crop images & purchase | ✅ |
| Order creation with escrow funding | ✅ |
| Escrow summary & tracking | ✅ |
| Logistics tracking (shipment stages) | ✅ |
| Audit log | ✅ |
| Bilingual UI (English / Swahili) | ✅ |
| Mock DB with JSON persistence | ✅ |
| Test suite (Vitest) | ✅ |

## Stack

- **Frontend**: React 18 + Vite
- **Backend**: Express + JWT + bcrypt + Joi + pino + helmet
- **Database**: PostgreSQL schema ready; in-memory mock DB for dev

## Quick Start

```bash
# Install
npm install
npm install --workspace frontend
npm install --workspace backend

# Start backend (port 5001)
cd backend && npm run dev

# Start frontend dev server (port 5173)
cd frontend && npm run dev

# Or build frontend for production
cd frontend && npm run build && npx vite preview
```

## Default users (mock mode)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@kilimo.com | AdminPass123! |
| Supplier | *(register via UI)* | — |
| Buyer | *(register via UI)* | — |

> Admin can approve pending products via QC Lab tab.

## Testing

```bash
# Start the backend first, then:
npm test
```

## Deployment

```bash
# Production with PM2
pm2 start ecosystem.config.cjs
```

## Project Structure

```
kilimolink/
├── frontend/          React + Vite SPA
│   └── src/
│       ├── components/   UI components
│       ├── theme.js      Shared design tokens
│       ├── translations.js  Bilingual strings
│       └── api.js        API client
├── backend/           Express API
│   └── src/
│       ├── routes/       API endpoints
│       ├── controllers/  Request handlers
│       ├── services/     Business logic
│       ├── models/       DB queries
│       ├── middleware/   Auth, validation, rate-limiting
│       └── db-mock.js    In-memory mock database
├── database/          PostgreSQL schema
├── docs/              API spec & deployment guide
└── tests/             Vitest test suite
```

## License

Private — KilimoLink

