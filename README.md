# LLM-to-SQL Banking Data Assistant

A full-stack chat application where users ask natural-language questions about banking data, and receive answers derived from a structured SQLite database via Gemini Flash.

## Architecture

```
frontend/   React + TypeScript (Vite) — chat UI
server/     Express.js + TypeScript — REST API, LLM integration, SQLite
```

**Flow:**
1. User types a question in the chat UI
2. Frontend sends `POST /api/query` with the question
3. Server sends question + DB schema to Gemini Flash, which returns a structured JSON query plan
4. Server validates the plan against a whitelist and builds safe parameterized SQL
5. SQL is executed against SQLite; results returned as JSON
6. Frontend displays the plain-text answer + data table

## Setup

### Prerequisites
- Node.js 18+
- A [Gemini API key](https://aistudio.google.com/apikey)

### 1. Clone and configure environment

```bash
cp .env.example server/.env
# Edit server/.env and set your GEMINI_API_KEY
```

### 2. Install and start the server

```bash
cd server
npm install
npm run dev
```

Server starts on `http://localhost:3001`. The SQLite database is created and seeded automatically on first run.

### 3. Install and start the frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend starts on `http://localhost:5173`.

## Sample Questions

- "Show all branches"
- "How many onboarding applications were rejected?"
- "Top 5 customers by total transaction amount"
- "Show all retail customers"
- "Compare approved vs rejected applications by segment"

## Database Schema

| Table | Description |
|-------|-------------|
| `customers` | 50 customers across Retail / SME / Corporate segments |
| `branches` | 10 branches across Indian cities |
| `onboarding_applications` | ~100 applications with Approved / Rejected / Pending status |
| `transactions` | ~200 Credit and Debit transactions |

## Assumptions

- Single-user, no authentication
- SQLite chosen for zero-config local setup
- The LLM never generates raw SQL — it produces a JSON query plan which the server converts to parameterized SQL (injection-safe)
- Results capped at 50 rows

## Known Limitations

- Complex multi-table JOINs are not supported in the current query builder
- No chart visualisations (plain text + table only)
- No conversation memory — each question is independent

## How to Productionise

- Replace SQLite with PostgreSQL
- Add JOIN support to the SQL builder for cross-table queries
- Add chart rendering (Recharts or Chart.js)
- Add rate limiting and authentication
- Store chat history in the database
- Stream LLM responses using Server-Sent Events