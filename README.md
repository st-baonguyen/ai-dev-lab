# ai-lab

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

Open [http://localhost:3000](http://localhost:3000). The Prisma client is generated into `generated/prisma`.

If the `add_auth` migration fails, your local database still has users from before Google sign-in, and their number ids cannot become UUIDs. Check that `pnpm prisma migrate status` shows `localhost:5433`, then run `pnpm prisma migrate reset` once and seed again. This deletes all data in that database.

Run the whole stack (db + migrate + app) in containers instead:

```bash
docker compose up --build
```

### Google sign-in

The app starts without these values; only signing in fails until they are set. Create an OAuth client of type "Web application" in the Google Cloud console with the redirect URI `http://localhost:3000/api/auth/callback/google`, then add to `.env`:

| Variable                                   | Value                                                              |
| ------------------------------------------ | ------------------------------------------------------------------ |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | From the OAuth client                                              |
| `BETTER_AUTH_SECRET`                       | At least 32 random characters, e.g. from `openssl rand -base64 32` |
| `BETTER_AUTH_URL`                          | The address in the browser, `http://localhost:3000`                |

Docker compose passes these four values to the `app` service and to the dev container. After changing one, recreate the container: `docker compose up -d` with the same files as before. Never commit real values: this repository is public.

### Super admin

Every new user is a `USER`. To make someone a super admin, let them sign in once, then change their role in the database. It works from their next page load, and signing in again does not change it. For the local database, with the email in lower case (the command must answer `UPDATE 1`):

```bash
docker compose exec db psql -U postgres -d ailab -c "UPDATE \"User\" SET role = 'SUPER_ADMIN' WHERE email = 'you@example.com'"
```

Use `'USER'` to take the role away again.

### Main packages

| Package                                    | Used for                                                                                         |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| `next` 16, `react` 19, `tailwindcss` 4     | App Router, Server Components, styling                                                           |
| `next-intl`                                | Vietnamese, English and Korean UI (`core/i18n/`)                                                 |
| `prisma` 7, `@prisma/adapter-pg`           | PostgreSQL access, only from `core/services` (and `core/auth.ts` for Better Auth)                |
| `better-auth`                              | Google sign-in and sessions (`core/auth.ts`)                                                     |
| `zod` 4                                    | One schema per input, shared by forms, Server Actions and the API                                |
| `react-hook-form`, `@hookform/resolvers`   | Form state and inline validation with the Zod schema                                             |
| `@tanstack/react-query`                    | Reads the browser repeats by itself (search as you type, polling); pages read data on the server |
| `@testing-library/*`, `jsdom`              | Component and hook tests, in a simulated browser                                                 |
| `vitest`, `eslint`, `prettier`, `lefthook` | Tests (CI needs 90% coverage), linting, formatting, git hooks                                    |

## AI-Driven Development Lab

**Current level: L5** ([evidence](docs/ai-levels/evidence/L5.md)) · Reached: L1, L2, L3, L5 · In progress: L4, 1 of 5 boxes done, the rest come with `FEAT-01` PR 7 and 8a ([evidence](docs/ai-levels/evidence/L4.md), [PR status](docs/plans/FEAT-01-roadmap.md)); L6, the agent side of the flow is in place, 1 of 10 boxes done ([evidence](docs/ai-levels/evidence/L6.md)) · L6–L8 out of scope for `FEAT-01` · Plan: [docs/ai-levels/PLAN.md](docs/ai-levels/PLAN.md) · Evidence: [docs/ai-levels/evidence/](docs/ai-levels/evidence/)

Levels L1–L8 of the SupremeTech **AI-Driven Development** playbook (2026/10), with the detailed checklist below.

### Overview

| Level | Phase      | Capability     | Status |
| ----- | ---------- | -------------- | ------ |
| L1    | Foundation | Basic setup    | ✅     |
| L2    | Foundation | Advanced setup | ✅     |
| L3    | Foundation | Plan-first     | ✅     |
| L4    | Discipline | Isolation      | 🟡     |
| L5    | Discipline | Enforcement    | ✅     |
| L6    | Discipline | Spec + TDD     | 🟡     |
| L7    | Scale      | Parallel       | ⬜     |
| L8    | Scale      | Autonomous     | ⬜     |

### How to use the checklist

1. Work through the levels in order. L1–L5 are one branch (`chore/lN-<name>`) and one PR each. L6–L8 take several PRs: the tooling first, then the features that prove the level.
2. Tick a box only when the work is merged **and** recorded in `docs/ai-levels/evidence/LN.md` (copy [`_template.md`](docs/ai-levels/evidence/_template.md)).
3. A level is **reached** when every box in it is ticked, even if a lower level is still open. Then set its row in the overview above to ✅ and update **Current level**, the highest level reached. A level with work under way is marked 🟡.
4. Metric boxes need a measured number in the evidence file, not an estimate.

### L1 · Basic setup — ready on day one

- [x] `CLAUDE.md` created with `/init`, imports `@AGENTS.md`, trimmed by hand to what the code cannot tell the agent (no README duplication)
- [x] 3 scoped rules in `.claude/rules/` for the busiest areas (`app/**`, `prisma/**` + `core/db/**`, tests), each stating the mistake it prevents
- [x] At least 3 skills in `.claude/skills/` with precise, trigger-oriented descriptions (now: `api-design`, `errors`, `database`, `components`, `typescript`, `driven-flow`, `spec`, `create-pr`, `prisma-cli`, `prisma-client-api`, `prisma-orm-setup`)
- [x] One approved agent for this repo, documented in `CLAUDE.md`
- [x] No rule contradicts `CLAUDE.md`; each rule stays inside its scope
- [x] Metric (speed): first agent-assisted PR merged within 1 day — PR link in `L1.md`

### L2 · Advanced setup — a controlled environment

- [x] `.devcontainer/devcontainer.json` runs the repo on the same Node image as `Dockerfile`, with the `db` service from `docker-compose.yml`
- [x] No production credentials in the sandbox; `.env` and secrets are not mounted from the host
- [x] `.mcp.json` added only for tasks that need outside data, with least access (e.g. Context7 docs, Postgres MCP via a read-only role)
- [x] Session rules in `CLAUDE.md`: one task per session, `/clear` between tasks, `/compact` before the context fills

### L3 · Plan-first — think before coding

- [x] `.github/pull_request_template.md` has a **Plan** section (areas changed, interfaces touched, how to verify)
- [x] Rule in `CLAUDE.md`: multi-file or unclear tasks start in read-only plan mode; one-sentence diffs skip it
- [x] Plans fit on one screen and are saved with the PR (`docs/plans/<branch>.md`)
- [x] A person approves the plan before coding; a change of direction updates the plan first, then the code

### L4 · Isolation — tasks never collide

- [ ] `scripts/worktree-setup.sh <branch>` creates one worktree + one branch per task, writes it an env file of its own (no secrets copied), installs from the shared pnpm store
- [ ] Each worktree gets its own port (3001, 3002, …) and its own Postgres database
- [ ] `scripts/worktree-prune.sh` removes merged worktrees, branches and databases
- [x] Worktree folder is git-ignored; the sandbox mounts the repo root (not just the worktree)
- [ ] Two tasks run side by side without touching each other's state

### L5 · Enforcement — checks that never forget

- [x] Layer 1 · Agent hooks in `.claude/settings.json`: block destructive commands, hook bypass (`--no-verify`), env and secret reads, env dumps and merges; ask before editing the agent hooks and settings, `.mcp.json`, `lefthook.yml` and `.github/**`
- [x] Layer 2 · Git hooks (Lefthook): Prettier, ESLint, gitleaks on pre-commit (under 30 seconds); `tsc` and tests on pre-push
- [x] Layer 3 · CI gate `.github/workflows/ci.yml`: install from lockfile, `prisma generate`, format, lint, typecheck, test, build, Gitleaks, Semgrep, OSV-Scanner
- [x] Layer 4 · Merge policy: ruleset on `main` (pull request required, all 7 CI checks green, no force push or deletion, nobody bypasses it; no approval required while the repo has one person)
- [x] CI fails on new `eslint-disable` / `@ts-*` comments (ESLint `noInlineConfig`, `ban-ts-comment`); `nosemgrep` and `gitleaks:allow` are ignored
- [x] Metric (quality): 0 lint, type or secret findings reaching CI

### L6 · Spec-driven + TDD — specs define done

- [x] `docs/specs/_template.md`: EARS requirements, criterion IDs (`FEAT-xx-ACn`), out-of-scope, unchanged behavior; three spec tiers (Tier 0 plan only, quick, full), each with its own approval
- [ ] Specs stay at ≤ 7 criteria, one reviewable PR each, without vague words (`scripts/spec-check.sh lint`)
- [ ] Test stack in place: Vitest (unit), Playwright (e2e), Stryker (mutation)
- [ ] The `test-writer` agent writes the tests from the approved spec; they cite criterion IDs, are committed first and fail for the right reason (`scripts/spec-check.sh red`)
- [ ] Edit hook: once the tests are committed, only the `test-writer` agent changes them (`guard-scope.sh`)
- [ ] CI rejects test edits in implementation commits; spec changes land before behavior changes
- [ ] `FEAT-02` (not chosen yet) delivered: approved spec → red tests → implementation → green
- [ ] Metric (speed): ≤ 1 QA round trip per feature
- [ ] Metric (quality): 100% of criteria covered by tests, mutation score > 70%
- [ ] Baseline for L7 recorded: lead time from spec approval to merge, and change failure rate

### L7 · Parallel — more work, same quality

- [ ] 2–3 features (`FEAT-03..05`) with approved specs, each touching a separate module
- [ ] 2 sessions in parallel to start with, at most 3, one worktree each (needs L4)
- [ ] Hooks stop edits outside the plan, to tests or to migrations (`guard-scope.sh`, built at L6), and no deviation gets past them
- [ ] Notification / Stop hooks call the reviewer; draft PRs, opened when the plan is approved, act as the status board
- [ ] Review done in batches, WIP limit lowered when PR wait time grows
- [ ] Metric (speed): lead time from spec approval to merge 30% below L6 (`FEAT-02` baseline)
- [ ] Metric (quality): change failure rate no higher than at L6

### L8 · Autonomous — agents deliver, people decide

- [ ] `.github/workflows/agent.yml` (`claude-code-action@v1`) runs only on issues labeled `agent-ready` by someone with rights, each with an approved spec
- [ ] Unattended runs only in a hardened sandbox on a trusted repo: the image and checks of CI, no secret but the model key, no run started by an outsider or a fork
- [ ] Each run has a turn limit, retry limit, timeout and budget, with full logs
- [ ] Least-privilege token (OIDC or scoped secret); agents cannot merge (a ruleset asks for a person's approval on agent PRs), all four check layers stay on
- [ ] Cap on open agent PRs; issue, comment and dependency-doc content treated as data (prompt-injection guard)
- [ ] Review by risk, evidence before the diff: daily feature map (criteria met, risk, evidence, deviations) in `L8.md`
- [ ] 3–5 `agent-ready` issues with specs processed end to end
- [ ] Metric (speed): > 50% of agent-ready issues reach a PR unattended
- [ ] Metric (quality): > 70% of agent PRs merged without manual rework
