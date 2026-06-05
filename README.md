# OnCore Aviation – Inventory Management System

React 18 + Supabase + Vercel. See the deployment spec for full details.

## Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) v18+
- A [Supabase](https://supabase.com) project (free tier)

### 1. Install dependencies
```
npm install
```

### 2. Configure environment
Copy `.env.example` to `.env` and fill in your Supabase credentials:
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

### 3. Set up the database
In your Supabase project, open the SQL Editor and run:
```
supabase/migrations/001_initial_schema.sql
```

### 4. Add the logo
Copy `Logo with the airplane and lateral name under the logo.jpg` to `public/logo.png`
(convert to PNG or rename — Vite will serve either format).

### 5. Run locally
```
npm run dev
```

## Deployment (Vercel)

1. Push this repo to GitHub
2. Import the repo in [Vercel](https://vercel.com)
3. Add environment variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
4. Deploy — Vercel builds automatically on every push to `main`

## Environment Variables

| Variable | Description |
|---|---|
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase anonymous/public key |

> **Note:** The spec uses `REACT_APP_` prefixes (Create React App convention). This project uses Vite, so the prefix is `VITE_` instead.
