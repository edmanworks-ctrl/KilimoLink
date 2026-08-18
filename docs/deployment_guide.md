# KilimoLink Deployment Guide

## Frontend

1. Navigate to `kilimolink/frontend`
2. Run `npm install`
3. Run `npm run build` to create the production bundle

## Backend

1. Navigate to `kilimolink/backend`
2. Run `npm install`
3. Create or update `.env` with the correct `DATABASE_URL`
4. Run `npm run dev` or `npm start`

## Database

1. Create the PostgreSQL database:
   ```sql
   CREATE DATABASE kilimolink;
   ```
2. Run `database/schema.sql` to create tables.

## Notes

- The backend is a full Express API with the following modules:
  - **Auth** (`/api/auth`) — register, login, refresh, logout (JWT + bcrypt)
  - **Products** (`/api/products`) — supplier listing, QC approve/reject, marketplace
  - **Orders** (`/api/orders`) — order ledger, status, tracking, disputes
  - **Escrow** (`/api/escrow`) — escrow summary, release, refund
  - **Audit** (`/api/audit`) — immutable operation log
  - **Upload** (`/api/upload`) — multer-based product image uploads (stored in `backend/uploads/`, served at `/uploads`)
- Without a `DATABASE_URL`, the backend runs in **mock mode** (`db-mock.js`) with JSON persistence at `backend/data/mock-data.json`.
- Add routes in `backend/src/routes` and controllers in `backend/src/controllers`.
