# AI Study Workspace

## Overview

Full-stack AI-powered study tool with a multi-agent architecture. Two agents work together:
- **Researcher Agent** — fetches Wikipedia summaries + Open Library books
- **Writer Agent** — formats notes (optionally enhanced with Groq AI if `GROQ_API_KEY` is set)

npm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: npm workspaces (no pnpm required)
- **Node.js version**: 18+
- **Package manager**: npm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM (optional — not required for study features)
- **Validation**: Zod, `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + Tailwind CSS + Framer Motion

## Running Locally (Windows / macOS / Linux)

### Prerequisites
- [Node.js](https://nodejs.org/) 18 or higher (includes npm)
- That's it — no pnpm needed

### Setup

```bash
# 1. Install all dependencies
npm install

# 2. Start the app (API + frontend together)
npm run dev
```

Open **http://localhost:5173** in your browser.

### Optional: Groq AI key for enhanced notes

Without a key the app works fully — notes are formatted locally. With a key, notes are improved by Groq's Llama3 model:

**Windows (Command Prompt):**
```cmd
set GROQ_API_KEY=your_key_here
npm run dev
```

**Windows (PowerShell):**
```powershell
$env:GROQ_API_KEY="your_key_here"
npm run dev
```

**macOS / Linux:**
```bash
GROQ_API_KEY=your_key_here npm run dev
```

Or create a `.env` file in the project root:
```
GROQ_API_KEY=your_key_here
```

## Key Commands

- `npm run dev` — start both API server (port 8080) and frontend (port 5173) together
- `npm run build` — typecheck + build all packages
- `npm run typecheck` — full typecheck across all packages

## Project Structure

```
artifacts/
  ai-study-workspace/    # React + Vite frontend (port 5173 locally)
  api-server/            # Express API server (port 8080 locally)
    src/routes/study.ts  # Researcher + Writer agents
lib/
  api-spec/              # OpenAPI spec (source of truth)
  api-client-react/      # Generated React Query hooks
  api-zod/               # Generated Zod validation schemas
  db/                    # Drizzle ORM schema (optional)
scripts/                 # Utility scripts
```

## Notes

- No database required — the study feature is stateless (Wikipedia + Open Library APIs)
- `file:` protocol references are used for local lib packages — understood by both npm and pnpm
- On Replit, workflows use pnpm internally but the user-facing commands are all npm-based
