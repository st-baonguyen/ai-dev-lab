# ai-lab

A lab repo for proving the levels of the SupremeTech **AI-Driven Development** playbook (2026/10), one level at a time, with evidence kept in the repo.

Stack: Next.js 16 (App Router), React 19, Prisma 7 with the `pg` adapter, PostgreSQL 17 in Docker, pnpm.

## Getting Started

```bash
# 1. Install dependencies
pnpm install

# 2. Start PostgreSQL (host port 5433 by default, override with DB_PORT)
docker compose up -d db

# 3. Point Prisma at it
echo 'DATABASE_URL="postgresql://postgres:postgres@localhost:5433/ailab"' > .env

# 4. Apply migrations, generate the client, seed sample data
pnpm prisma migrate dev
pnpm prisma db seed

# 5. Run the dev server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). The Prisma client is generated into `app/generated/prisma`.

Run the whole stack (db + migrate + app) in containers instead:

```bash
docker compose up --build
```

---

## AI-Driven Development Lab

**Current level: L0** · Detailed checklist: [docs/ai-levels/CHECKLIST.md](docs/ai-levels/CHECKLIST.md) · Plan: [docs/ai-levels/PLAN.md](docs/ai-levels/PLAN.md) · Evidence: [docs/ai-levels/evidence/](docs/ai-levels/evidence/)

A level is reached only when every box for it in the checklist, and in every lower level, is ticked with evidence. Then mark its row ✅ and update **Current level**.

### Overview

| Level | Phase | Capability | Quality target | Status |
|---|---|---|---|---|
| L1 | Foundation | Basic setup | < 1 convention comment per PR | ⬜ |
| L2 | Foundation | Advanced setup | 0 repeated mistakes a rule already covers | ⬜ |
| L3 | Foundation | Plan-first | 100% of multi-file PRs have an approved plan | ⬜ |
| L4 | Discipline | Isolation | 0 incidents from shared state | ⬜ |
| L5 | Discipline | Enforcement | 0 lint / type / secret findings reach CI | ⬜ |
| L6 | Discipline | Spec + TDD | 100% criteria tested, mutation score > 70% | ⬜ |
| L7 | Scale | Parallel | Change failure rate no higher than L6 | ⬜ |
| L8 | Scale | Autonomous | > 70% of agent PRs merged without manual rework | ⬜ |
