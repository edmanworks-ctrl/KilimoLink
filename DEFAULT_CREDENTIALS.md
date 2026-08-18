# KilimoLink Default Credentials

## ⚠️ Security

All credentials below are **development-only placeholders**.
Replace with real values before any deployment and never commit real secrets.

## 👤 Demo Test Accounts (mock mode — seeded in db-mock.js)

These accounts are pre-seeded when running in mock database mode and available via
the one-click demo login buttons on the login page:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@kilimo.com | AdminPass123! *(dev only)* |
| Supplier | supplier@demo.com | supplier123 *(dev only)* |
| Buyer | buyer@demo.com | buyer12345 *(dev only)* |

In PostgreSQL mode these are **not** seeded — create supplier/buyer accounts via the
register API, and seed the admin directly in the database.

## 🔧 Database Setup

1. Install PostgreSQL
2. Create database and user:
```sql
CREATE DATABASE kilimolink;
CREATE USER kilimolink_user WITH PASSWORD '<your-secure-password>';
GRANT ALL PRIVILEGES ON DATABASE kilimolink TO kilimolink_user;
```
3. Set `DATABASE_URL` in `backend/.env`
4. Restart backend

## 📝 Creating test users

```bash
curl -X POST http://localhost:5001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"supplier@example.com","name":"Test Supplier","password":"securepass123","role":"supplier"}'
```

Note: Register does **not** accept `role: "admin"`. Admin users must be seeded directly in the database.
