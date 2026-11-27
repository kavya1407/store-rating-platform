# StoreRate — Store Rating Platform

Full-stack web application built with **Express.js + TypeScript**, **PostgreSQL**, and **React (Vite + TypeScript)** for managing registered stores and 1–5 star ratings with role-based access control.

## Features Implemented

### Roles & Single Login System
- **Single Login (`/login`)** for all roles (`ADMIN`, `USER`, `STORE_OWNER`), redirecting to each role's workspace.
- **Normal User Registration (`/register`)** with Name, Email, Address, and Password.
- **Password Update** available to all authenticated users after logging in.

### System Administrator (`/admin`)
- Dashboard metrics: **Total Users**, **Total Stores**, and **Total Submitted Ratings**.
- Add new **Stores** (Name, Email, Address, optional Store Owner assignment or inline Store Owner creation) and **Users** (Normal User, System Admin, Store Owner).
- Filterable and sortable **Stores** and **Users** listings (filters: Name, Email, Address, Role; ascending/descending sorting on key columns).
- **User Details** modal showing Name, Email, Address, Role, and (for Store Owners) their store's average Rating.

### Normal User (`/stores`)
- View all registered stores with **Store Name**, **Address**, **Overall Rating**, and **Your Submitted Rating**.
- Search stores by **Name** and **Address**, with sortable columns.
- Submit or modify a rating (1–5 stars) for any store.

### Store Owner (`/owner`)
- Dashboard displaying **Average Store Rating** and **Total Ratings**.
- Sortable table of users who submitted ratings for their store.

### Form Validations (Frontend + Backend + DB Constraints)
- **Name**: 20 to 60 characters
- **Address**: Required, max 400 characters
- **Password**: 8 to 16 characters, at least one uppercase letter and one special character
- **Email**: Standard email format validation
- **Rating**: Integer between 1 and 5

## Project Structure

- `docker-compose.yml` — PostgreSQL 16 database service
- `backend/` — Express + TypeScript REST API, SQL migrations, seed script, Vitest integration tests
- `frontend/` — React + TypeScript + Vite SPA

## Quick Start

1. **Start PostgreSQL**:
   ```bash
   docker compose up -d
   ```

2. **Configure & Run Backend**:
   ```bash
   cd backend
   cp .env.example .env
   npm install
   npm run db:migrate
   npm run db:seed
   npm run dev
   ```

3. **Run Frontend**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. **Run Backend Tests**:
   ```bash
   cd backend
   npm test
   ```

## Seeded Demo Accounts

| Role | Email | Password |
| --- | --- | --- |
| System Admin | `admin@storerating.com` | `Admin@1234` |
| Normal User | `user@storerating.com` | `User@1234` |
| Store Owner | `owner.roasters@storerating.com` | `Owner@1234` |
