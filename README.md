# RetentionIQ

AI-powered records retention and compliance management platform. RetentionIQ helps organizations manage retention policies, track record lifecycles, flag compliance exceptions, and leverage AI for intelligent classification and insights.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Angular 18, Angular Material, Tailwind CSS, Chart.js |
| Backend | Node.js, Express, TypeScript, Prisma ORM |
| Database | PostgreSQL 16 |
| AI | OpenAI GPT (chat, classification, scan, explanations) |
| Auth | JWT with bcrypt password hashing |

## Features

- **Dashboard** — KPI cards, compliance stats, and charts for at-a-glance oversight
- **Records Workbench** — Browse, filter, and manage records with inline detail drawer
- **Policy Explorer** — View and navigate retention policies by category and retention period
- **Exceptions** — Surface compliance violations, overdue dispositions, and policy mismatches
- **AI Assistant** — Chat interface for natural-language questions, record classification, bulk scan, and policy explanations
- **Intake Scan** — AI-driven classification of new or unprocessed records
- **Audit Trail** — Per-record action history for compliance evidence
- **Legal Hold** — Flag records under legal hold to prevent premature disposition

## Project Structure

```
retention-iq/
├── backend/
│   ├── src/
│   │   ├── prisma/          # Schema, migrations, seed data
│   │   ├── routes/          # Express route handlers
│   │   ├── services/        # OpenAI integration
│   │   ├── middleware/       # JWT auth middleware
│   │   └── server.ts        # Express entry point
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/        # Services, guards, interceptors, models
│   │   │   ├── features/    # Page components (dashboard, retention-review, etc.)
│   │   │   ├── layout/      # Shell, sidebar, header
│   │   │   └── shared/      # Reusable UI components (kpi-card, risk-badge, etc.)
│   │   └── styles.scss
│   └── package.json
├── docker-compose.yml        # PostgreSQL service
└── .env                      # Environment variables (not committed)
```

## Prerequisites

- **Node.js** >= 18
- **Docker** (for PostgreSQL) or a local PostgreSQL 16 instance
- **OpenAI API key** (for AI features)

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/narasimhahyland/retention-iq.git
cd retention-iq
```

### 2. Configure environment variables

Create a `.env` file in the project root:

```env
DATABASE_URL="postgresql://retentioniq:retentioniq_dev@localhost:5432/retentioniq?schema=public"
OPENAI_API_KEY="your-openai-api-key"
JWT_SECRET="your-jwt-secret"
PORT=3000
```

### 3. Start PostgreSQL

```bash
docker compose up -d
```

### 4. Set up the backend

```bash
cd backend
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

The API will be available at `http://localhost:3000`.

### 5. Set up the frontend

```bash
cd frontend
npm install
npm start
```

The app will be available at `http://localhost:4201`.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/auth/login` | Authenticate and receive JWT |
| `GET` | `/api/auth/me` | Get current user profile |
| `GET` | `/api/records` | List records with filtering |
| `GET` | `/api/records/:id` | Get record details |
| `PATCH` | `/api/records/:id` | Update a record |
| `POST` | `/api/records/bulk-action` | Bulk operations on records |
| `GET` | `/api/policies` | List retention policies |
| `GET` | `/api/policies/:id` | Get policy details |
| `GET` | `/api/compliance/dashboard` | Compliance dashboard stats |
| `GET` | `/api/compliance/exceptions` | List compliance exceptions |
| `POST` | `/api/compliance/scan` | Run compliance scan |
| `POST` | `/api/ai/chat` | AI chat conversation |
| `GET` | `/api/ai/explain/:recordId` | AI explanation for a record |
| `GET` | `/api/ai/insights` | AI-generated insights |
| `POST` | `/api/ai/classify` | AI record classification |
| `POST` | `/api/ai/scan` | AI-powered bulk scan |
| `POST` | `/api/ai/search` | AI semantic search |
| `GET` | `/api/audit/:recordId` | Audit trail for a record |
| `GET` | `/api/health` | Health check |

## Available Scripts

### Backend (`backend/`)

| Script | Command | Description |
|--------|---------|-------------|
| `dev` | `npm run dev` | Start dev server with hot reload |
| `build` | `npm run build` | Compile TypeScript |
| `start` | `npm run start` | Run compiled output |
| `db:migrate` | `npm run db:migrate` | Run Prisma migrations |
| `db:seed` | `npm run db:seed` | Seed database with demo data |
| `db:reset` | `npm run db:reset` | Reset database and re-run migrations |
| `db:generate` | `npm run db:generate` | Regenerate Prisma client |

### Frontend (`frontend/`)

| Script | Command | Description |
|--------|---------|-------------|
| `start` | `npm start` | Serve at localhost:4201 |
| `build` | `npm run build` | Production build |
| `test` | `npm run test` | Run unit tests |

## Database Schema

Key models managed by Prisma:

- **User** — Authentication and role-based access
- **RetentionPolicy** — Retention rules (period, legal hold, archive/delete actions)
- **Record** — Core entity with policy association, dates, risk level, tags, and metadata
- **AiRecommendation** — AI-generated suggestions per record
- **AuditLog** — Action history per record
- **LegalHold** — Hold records with affected record references
- **ComplianceStats** — Aggregated compliance metrics

## License

This project is proprietary. All rights reserved.
