# Book Lending System

Dynamic library app with **admin** and **user** authentication, PostgreSQL, and **real-time UI updates** (no page refresh) when the database changes—including edits you run directly in pgAdmin or `psql` during a demo.

## Features

| Admin | User |
|-------|------|
| Add / update / delete books | Browse available books |
| Change total & available copy counts | Borrow books |
| View all users & active loan counts | View full borrow history |
| View all borrowings & due dates | See return-by dates & status |
| Mark books returned | Return borrowed books |
| Activity log | Live catalog updates |

**Live sync:** PostgreSQL triggers emit `NOTIFY` on `books` and `borrowings` changes. The Node server listens and pushes events over Socket.io; the React UI refetches data automatically.

---

## What to do in PostgreSQL

### 1. Install PostgreSQL

Use PostgreSQL 14+ (pgAdmin optional). Remember your `postgres` user password.

### 2. Create database

Open **pgAdmin** → Query Tool, or use **psql**:

```sql
CREATE DATABASE booklending;
```

Connect to it:

```sql
\c booklending
```

### 3. Run schema and triggers

In pgAdmin, connect to `booklending` and run these files in order (File → Open or paste contents):

1. `database/schema.sql` — tables
2. `database/triggers.sql` — NOTIFY triggers for live frontend updates

Or from PowerShell (adjust path and user):

```powershell
psql -U postgres -d booklending -f "c:\Users\admin\booklending\database\schema.sql"
psql -U postgres -d booklending -f "c:\Users\admin\booklending\database\triggers.sql"
```

### 4. Configure backend

```powershell
cd c:\Users\admin\booklending\backend
copy .env.example .env
```

Edit `.env`:

```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/booklending
JWT_SECRET=any-long-random-string
BORROW_DAYS=14
CORS_ORIGIN=http://localhost:5173
```

### 5. Seed demo users and books

```powershell
npm install
npm run seed
```

Demo logins (password **`password123`**):

- **Admin:** `admin@library.com`
- **User:** `user@library.com`

### 6. Demo: change DB in front of professor (no refresh)

1. Start backend and frontend (see below).
2. Open the app in a browser and sign in as admin or user.
3. In pgAdmin Query Tool (connected to `booklending`), run for example:

```sql
-- Change available copies (UI updates automatically)
UPDATE books SET available_quantity = 10, total_quantity = 10 WHERE title = '1984';

-- Add a book
INSERT INTO books (title, author, isbn, total_quantity, available_quantity)
VALUES ('Demo Book', 'Live SQL', '9990000000001', 3, 3);

-- Change a due date
UPDATE borrowings SET due_date = CURRENT_DATE + 7 WHERE id = 1;
```

The **Live updates** badge stays green; tables refresh within about a second **without reloading the page**.

---

## Run the application

**Terminal 1 — API:**

```powershell
cd c:\Users\admin\booklending\backend
npm install
npm run dev
```

**Terminal 2 — Frontend:**

```powershell
cd c:\Users\admin\booklending\frontend
npm install
npm run dev
```

Open http://localhost:5173

---

## Project structure

```
booklending/
├── database/
│   ├── schema.sql      # Tables
│   ├── triggers.sql    # NOTIFY for real-time sync
│   └── seed.sql        # Optional SQL seed (use npm run seed instead)
├── backend/            # Express + Socket.io + JWT
└── frontend/           # React (Vite)
```

---

## API overview

| Method | Path | Role |
|--------|------|------|
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/register` | Public (creates user) |
| GET | `/api/books` | Auth |
| POST/PUT/DELETE | `/api/books` | Admin |
| GET | `/api/borrowings/my` | User |
| POST | `/api/borrowings/borrow` | User |
| GET | `/api/borrowings/all` | Admin |
| GET | `/api/admin/users`, `/api/admin/logs` | Admin |

---

## Troubleshooting

- **Login fails:** Run `npm run seed` in `backend` after schema is applied.
- **No live updates:** Ensure `triggers.sql` ran and backend is running (LISTEN client starts with server).
- **Connection refused:** Check `DATABASE_URL` in `.env` and that PostgreSQL service is running.
