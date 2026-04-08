# AI Study Workspace

## Overview

Full-stack AI-powered study tool with a multi-agent architecture. Two agents work together:
- **Researcher Agent** — fetches Wikipedia summaries + Open Library books
- **Writer Agent** — formats notes (optionally enhanced with Groq AI if `GROQ_API_KEY` is set)

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 18+ (24 on Replit)
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM (optional — not required for study features)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + Tailwind CSS + Framer Motion

## Running Locally

### Prerequisites
- [Node.js](https://nodejs.org/) 18+
- [pnpm](https://pnpm.io/installation) — install with: `npm install -g pnpm`

### Setup

```bash
# 1. Install dependencies
pnpm install

# 2. (Optional) Set your Groq API key for AI-enhanced notes
#    Create a .env file in the root or set it in your shell:
#    GROQ_API_KEY=your_key_here

# 3. Start both servers with one command
pnpm run dev
# OR
npm run dev
```

The app runs at:
- **Frontend**: http://localhost:5173
- **API**: http://localhost:8080

### If you get a Rollup or esbuild error on Windows

The lockfile was generated on Linux. Delete it and reinstall to get the right platform binaries:

```bash
# Delete the lockfile
del pnpm-lock.yaml       # Windows CMD
rm pnpm-lock.yaml        # macOS / Linux / Git Bash

# Reinstall for your platform
pnpm install

# Then start
pnpm run dev
```

### Optional: Groq AI key

Without a key the app works fully — notes are formatted locally. With a key, Groq's Llama3 model enhances the output:

```
GROQ_API_KEY=gsk_...
```

Set this as an environment variable or in a `.env` file in the project root.

## Key Commands

- `pnpm run dev` — start both the API server (port 8080) and frontend (port 5173)
- `npm run dev` — same as above (calls pnpm internally)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/api-server run dev` — run API server only
- `pnpm --filter @workspace/ai-study-workspace run dev` — run frontend only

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
```

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
