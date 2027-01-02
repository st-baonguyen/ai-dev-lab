# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## What this repo is

A lab for proving the levels (L1–L8) of the SupremeTech AI-Driven Development playbook, with evidence kept in the repo. The Next.js app itself is so far only a home page, Google sign-in and an admin area for topics, their questions and the Test time limit, in three languages; the tables of the whole quiz exist already; most work here is tooling and docs for the next level. Before working on a level, read `docs/ai-levels/PLAN.md` (Vietnamese, the step-by-step plan) and the checklist in the "AI-Driven Development Lab" section of `README.md` (English, what counts as done).

## Commands

pnpm only (`packageManager: pnpm@10.24.0`). `pnpm-workspace.yaml` sets `minimumReleaseAge: 10080` (7 days), so a package version published more recently will fail to install: pick an older version rather than working around it.

```bash
pnpm dev                       # next dev on :3000
pnpm build                     # next build (output: standalone)
pnpm lint --max-warnings 0     # eslint, flat config (eslint-config-next core-web-vitals + typescript); CI fails on any warning
pnpm format / format:check     # prettier write / check
pnpm typecheck                 # next typegen && tsc --noEmit; needs the Prisma client generated first
pnpm test                      # vitest run (unit tests in tests/: *.test.ts in Node, *.test.tsx in jsdom)
pnpm test:coverage             # the same with coverage; fails below 90%, as in CI
pnpm test:watch                # vitest in watch mode
scripts/spec-check.sh lint <spec>   # a spec in docs/specs/: complete and testable? Also: trace, red
scripts/worktree-setup.sh <branch>  # one task = one worktree with its own branch, port and database
scripts/worktree-prune.sh           # lists the merged worktrees; --yes removes them with branch and database

docker compose up -d db        # Postgres 17 on host port 5433 (override with DB_PORT)
pnpm prisma generate           # regenerate client after any schema change
pnpm prisma migrate dev        # create/apply migrations
pnpm prisma db seed            # runs `tsx prisma/seed.ts` (configured in prisma.config.ts)
docker compose up --build      # full stack: db -> migrate (one-shot) -> app
```

Unit tests use Vitest (`vitest.config.mts`, see the `testing` rule); Playwright and Stryker arrive at L6 per the plan.

## Checks that will stop you (L5)

Fix what a check reports; never switch it off. Details and evidence: `docs/ai-levels/evidence/L5.md`.

- **Agent guards** (`.claude/settings.json`, `.claude/hooks/`): a Bash command that names an env file, `.git/hooks` or `.git/config` is blocked, so edit files with Edit and pass commit messages with `git commit -F <file>`. `rm -rf`, `git push --force`, `--no-verify` and writing `git config` are blocked. An edit is blocked when the file is not in the `scope` block of the branch's plan, is a test of a change with a spec, or is a migration already on `main` (`guard-scope.sh`, see "Spec first"). Editing `.claude/settings.json`, `.claude/hooks/**`, `.mcp.json`, `lefthook.yml` or `.github/**` asks the user first.
- **Git hooks** (`lefthook.yml`, installed by `pnpm install`): pre-commit runs ESLint, Prettier (which also sorts Tailwind classes) and gitleaks on staged files; pre-push runs `pnpm typecheck` and `pnpm test`.
- **No suppression comments:** ESLint ignores `eslint-disable` comments (`noInlineConfig`) and bans `@ts-ignore` / `@ts-expect-error` / `@ts-nocheck`; Semgrep ignores `nosemgrep`, gitleaks ignores `gitleaks:allow`.
- **CI** (`.github/workflows/ci.yml`): `lint`, `typecheck`, `test`, `build`, `gitleaks`, `semgrep`, `osv-scanner`. There is no `CODEOWNERS` (one-person repo). A ruleset protects `main` (`.github/rulesets/main-protection.json`): changes go through a PR with every CI check green, no approval needed, and nobody can bypass it. The file is a copy: after changing it, update the ruleset on GitHub too.

## Sessions

- One task per session. A new, unrelated task starts with `/clear` (or a new session), so old files and dead ends do not steer it.
- Run `/compact` at a natural break (a step is done, checks pass) before the context fills up, and say what to keep: `/compact keep the plan, changed files and open failures`.
- After two failed attempts at the same fix, stop: write down what was learned, `/clear`, and start again with that in the prompt.

## Plan first (L3)

- A task that touches more than one file, or whose approach is unclear, starts in plan mode (read-only). A change you can describe in one sentence (a typo, one renamed variable, one copy fix) skips it.
- The plan fits on one screen: files to change, interfaces touched (routes, Server Actions, service use cases, schema, env) and how to verify. Save it as `docs/plans/<branch>.md` (`/` becomes `-`, e.g. `docs/plans/feat-quiz-i18n.md`) and commit it with the PR.
- Write no code until the user approves the plan. If the direction changes while coding, update the plan file first, get it approved, then change the code.
- From plan to PR, follow the `driven-flow` skill: after the approval, carry out the plan without stopping unless there is a gap, have a new Opus session review the result and fix what it finds. Only a real "must fix" (defined in `.claude/agents/code-reviewer.md`) leads to another round, and that round checks only the fixes; a change to docs only gets one round. At most 3 review rounds for one PR. Then commit, push and open the PR without asking again: approving the plan covers that, unless a gap is open, a "must fix" is left or no review could run. In the dev container the agent reports instead, and the user pushes from the host. A red CI check comes back to the agent to fix. The report comes when CI is green: the user reviews the PR then, and merges it. A change with a spec commits its plan and its tests locally before the implementation exists.
- The PR description has a short **Plan** section (`.github/pull_request_template.md`) that says how to verify. It does not link the plan file or any other file.
- FEAT-01 (quiz app) is split into PRs in `docs/plans/FEAT-01-roadmap.md`; spec in `docs/features/FEAT-01-quiz.md`. Read both before planning one of its PRs. There is no limit on the number of files in a PR.

## Spec first (L6)

- A change that adds or changes behavior a user or an API client can see starts with a spec: `docs/specs/FEAT-NN-<slug>.md`, from `_template.md`, written with the `spec` skill. Three tiers. **Tier 0**, plan only: nothing of that kind changes (refactor, tooling, docs), and every remaining `FEAT-01` PR, which the roadmap keeps at L2–L5. **Quick:** one behavior, at most 3 criteria, no change to the schema, to sign-in or to permissions; approved in the chat together with the plan. **Full:** everything else, at most 7 criteria, more means a second spec; approved by merging its own PR before the work starts.
- A criterion is one EARS sentence with an ID and a result a test can check: `FEAT-NN-ACn` for new behavior, `FEAT-NN-UBn` for behavior that must stay. The spec changes before the behavior does, and only with the user's answer.
- Tests come first. The `test-writer` agent writes them from the spec, each title starting with the ID. `scripts/spec-check.sh red <spec>` shows that the `AC` tests fail for the right reason and the `UB` tests pass. They are committed before any implementation, and from then on only that agent changes them.
- The plan of such a change has a `scope` block that names the spec and lists every file the change may touch (format in the `driven-flow` skill). `guard-scope.sh` blocks other edits, and `.claude/hooks/guard-scope.sh check` lists what was changed outside the block. A plan without the block is not limited.
- The commits of such a PR stay in the order plan, tests, implementation: merge it with a merge commit, never squash.
- `docs/features/FEAT-01-quiz.md` is an older spec in prose and stays as it is. Test the scripts with `bash scripts/test-spec-check.sh` and `bash .claude/hooks/test-guards.sh`.

## Agent reviews

The agent's review happens before the PR exists. The user reads its result in the chat once CI is green, and reviews the PR then. Nothing but one label is written on the PR. The hooks are in `.claude/settings.json`. Test the hooks with `bash .claude/hooks/test-review-hooks.sh`.

- **`code-reviewer`, before the commit** (`.claude/agents/`, read-only, on Opus): when a turn ends with code that has not been reviewed (docs and `*.md` do not count), the `Stop` hook asks for it. Check each finding, fix the real ones and tell the user what is left. Work done with the `driven-flow` skill is reviewed in its own session instead: `review-code.sh handoff` tells the hook so, for exactly that code.
- **`label-pr.sh`, after `gh pr create`:** a script, not an agent, picks one label by fixed rules. `feature`, `task`, `bug` or `chore`, from the `[Kind]` tag in the title. `t6-need-human-review` instead only when the PR touches env files, data (`prisma/schema.prisma`, `prisma/migrations/`, `docker/postgres/init/`), `core/auth.ts`, `proxy.ts`, `package.json`, `pnpm-workspace.yaml`, `lefthook.yml`, `Dockerfile`, `.github/`, `.devcontainer/`, `.mcp.json` or `dbhub.toml` (the list is in `label-pr.sh`), or when GitHub does not return the file list. Size, review rounds and unreviewed code do not change the label. A title without a tag gets no label unless such a file is touched. `label-pr.sh preview "<PR title>"` shows the label and the reasons before the PR exists. Never set these labels yourself.
- **Not covered by the hook:** PRs opened outside Claude Code and commits pushed after the PR was opened. Label such a PR with `.claude/hooks/label-pr.sh <number>`; the `driven-flow` skill does so after each push to an open PR.
- A kind label only means that no rule asks for a person: CI still has to pass, and a person merges.

## Worktrees (L4)

- `scripts/worktree-setup.sh <branch>` makes `.claude/worktrees/<branch>` (`/` becomes `-`) from the latest `origin/main`, with its own port, its own database `ailab_wt_…` and its own env file, and prints how to start the app. Run it again to finish a setup that failed; that also applies pending migrations, so not while one is a draft. Once the PR is merged, `scripts/worktree-prune.sh --yes` removes the three, and the local branch.
- On the host only: packages installed in the dev container are Linux ones, and the git hooks would fail with them at push time.
- Run `docker compose` from the main checkout only. In a worktree it starts a second, empty Postgres.
- A worktree has no Google keys. Use `DEV_ACTOR_ID` (below): Alice is a `USER`, and Bob is a `SUPER_ADMIN` in worktree databases only. To be a guest, use a private window: cookies of `localhost:3000` reach the other ports too.
- While the dev container runs, Docker also opens the files of a new worktree, and the setup can stop with `ENFILE: file table overflow`. Run it again, or stop the `workspace` container first.
- When an agent runs `pnpm dev`, Next.js adds a feedback block to `AGENTS.md` (`experimental.agentFeedback`). Take it out with `git restore AGENTS.md`, or `worktree-prune.sh` keeps the worktree.
- Test the scripts with `bash scripts/test-worktree.sh`.

## Dev container and MCP (L2)

- **Dev container** (`.devcontainer/`): same Node image as `Dockerfile`, plus the compose `db`. It mounts the repo but hides the host's `.env` and `.env.local` behind an empty file; settings come from `.devcontainer/docker-compose.yml`. Compose passes four sign-in values from the host's root env file by name (listed in `README.md`, "Google sign-in"): use development values only, and recreate the container after changing one. Do not mount `~/.ssh`, `~/.aws`, `~/.claude` or any other credentials.
- **Without the VS Code extension** (run on the host, from the repo root): `touch .env .env.local`, then `docker compose -f docker-compose.yml -f .devcontainer/docker-compose.yml up -d --build workspace db`. First time only: `docker compose -f docker-compose.yml -f .devcontainer/docker-compose.yml exec -u node -w /workspaces/ai-lab workspace sh -c "pnpm install --frozen-lockfile && pnpm prisma generate && pnpm prisma migrate deploy"`. Then start Claude Code with `... exec -u node -w /workspaces/ai-lab workspace claude` (without `-w` it opens in `/`, not the repo). `pnpm dev` in the container is reachable at `http://localhost:3000` on the host (it also holds ports 3001–3002, so worktrees on the host then start at 3003). The container does not start while one of these host ports is taken, e.g. by `pnpm dev` on the host or the root `app` service: stop that first, or set `WEB_PORT`, `WORKTREE_PORT_1` or `WORKTREE_PORT_2` to a free host port.
- **Git in the container:** started with `docker compose` as above, it has no git login. Opened with VS Code, it does: VS Code shares the host's git login and SSH agent, so a process inside can push to any repository the user can (accepted in `docs/ai-levels/evidence/L2.md`). Either way, for work in the repo root the user commits, pushes and opens the PR from the host.
- **MCP** (`.mcp.json`): `context7` for library docs (send library names and questions only, never project code or data) and `postgres` for reading the local database. Prefer `node_modules/next/dist/docs/` and the Prisma skills when they cover the question.
- **`postgres` is read-only**: it logs in as the `readonly` role (`docker/postgres/init/01-readonly-role.sql`) and `dbhub.toml` sets `readonly = true`. It cannot read `Session`, `Account` and `Verification`; a new table with secrets needs the same `REVOKE` in its migration and in that SQL file. Change data through migrations or the seed; never point it at the `postgres` user or a hosted database. A `db` volume created before L2 lacks the role: run the command at the top of that SQL file once.
- Add an MCP server only for a task that needs outside data, with least access and a pinned version.

## Architecture notes that need more than one file to see

- **Prisma 7, not 6.** Datasource URL lives in `prisma.config.ts` (loaded via `dotenv/config`), not in `schema.prisma`. The generator is `prisma-client` with output `generated/prisma` at the repo root (git-ignored, kept out of the `app/` routing folder), so import from `@/generated/prisma/client` (server) or `@/generated/prisma/browser` (client code), never `@prisma/client`. The client is constructed with the `@prisma/adapter-pg` driver adapter.
- **One client instance:** app code imports the singleton default export from `core/db/prisma.ts` (`server-only`, cached on `global` outside production), and only from Part 1 of a service in `core/services` (plus `core/auth.ts`, for the Better Auth adapter). `prisma/seed.ts` builds its own client because it runs outside Next.
- **Auth (`core/auth.ts`):** Better Auth with Google only. `getCurrentUser()` returns `{ id, name, role }` or `null`. `requireSuperAdmin()` guards an admin page: a guest goes to `/login`, any other user gets the not-found page. `User.role` in the database is the only source of roles: a new user is a `USER`, signing in never changes it, and an admin is set there by hand (`README.md`, "Super admin"). `getAuth()` builds the configuration on first use, because the build has no secrets: never call it at module scope. A session lasts 30 days from sign-in and is not renewed, because a Server Component cannot write the cookie. Sign-in and sign-out are Server Actions, and the only auth route is `app/api/auth/callback/google`. Do not add Better Auth's `[...all]` route: it lets users change their own name and picture.
- **`DEV_ACTOR_ID` is temporary:** outside production, `DEV_ACTOR_ID=00000000-0000-7000-8000-000000000001 pnpm dev` acts as the seeded user Alice and wins over a real session. Alice is a `USER`; to act as a super admin, use the id of your own account. To change or remove it, edit `resolveDevActorId` in `core/services/user.service.ts` and the branch that calls it in `getCurrentUser()`.
- **Check `DATABASE_URL` before destructive Prisma commands.** `.env` may point at a hosted database rather than the local compose `db` (`postgresql://postgres:postgres@localhost:5433/ailab`). Do not run `migrate dev`, `migrate reset`, `db push` or the seed against a non-local URL without asking.
- **Next.js 16 config** (`next.config.ts`): `cacheComponents` and `partialPrefetching` are on, which change how data fetching and caching behave in Server Components; check `node_modules/next/dist/docs/` before using caching, `fetch`, or dynamic APIs. Tailwind v4 is wired through the Turbopack CSS loader (`@tailwindcss/turbopack`), not PostCSS. Route props use the generated global types (`LayoutProps<"/[locale]">`, `PageProps<"/[locale]/...">`).
- **Three languages (`next-intl`, `core/i18n/`):** every page lives under `app/[locale]/` (`vi`, `en`, `ko`), which also holds the root layout. No text in components: add the key to all three files in `core/i18n/messages/` (a test compares them) and read it with `useTranslations` / `getTranslations`. Import `Link`, `useRouter`, `usePathname` and `redirect` from `@/core/i18n/navigation`, not from `next/*`. `proxy.ts` sends a URL without a locale to the language in the `NEXT_LOCALE` cookie, else `vi`; the browser's language is ignored on purpose. The locale comes from `next/root-params`, which Server Actions and Route Handlers cannot read: pass it in.
- **Forms and client data:** forms use React Hook Form with the server's Zod schema through `useZodForm`. TanStack Query is only for GETs the browser repeats by itself, through `core/api-client`; pages read data in Server Components and writes go through Server Actions. How to use `useZodForm` (`shared/hooks/`) and `QueryProvider` (`core/contexts/`) is in the `components` skill. Do not add another form or data-fetching library.
- **Docker build:** the `builder` stage runs `prisma generate` with a dummy `DATABASE_URL`, so nothing in the build may connect to the DB at build time. `.dockerignore` excludes `.env*`, `.claude` and `generated`.
- `@/*` maps to the repo root (`tsconfig.json`).

## Approved agent

Claude Code is the one approved coding agent for this repo (CLI, desktop app or IDE extension). It reads this file, `.claude/rules/`, `.claude/skills/` and `.claude/agents/`; that is the whole agent setup.

- Do not add configuration for other agents (`.cursor/`, `.windsurf/`, `.github/copilot-instructions.md`, …). `AGENTS.md` exists only because `next dev` writes it, and it is imported at the top of this file.
- Changing the approved agent is a team decision: update this section in its own PR.

## Conventions

- Commits: Conventional Commits `type(scope): subject` (e.g. `docs(ai-levels): ...`, `chore(tooling): ...`). PR titles: `[Feature] ...` / `[Task] ...` style, description from `.github/pull_request_template.md`. The `create-pr` skill sets only the base-branch label; the kind label comes from `label-pr.sh` (see "Agent reviews"). Use that skill for any commit or PR.
- Lab work: L1–L5 are one branch `chore/lN-<name>` and one PR each; L6–L8 take several PRs, the tooling first and then the features that prove the level. Record evidence in `docs/ai-levels/evidence/LN.md` (copy `_template.md`); tick a README checklist box only once it has a link or a measured number, and update the overview table and "Current level" when a level is reached.
- Code layout and layer rules: `.claude/rules/architecture.md` (always loaded), plus path-scoped rules for `app/**`, the API, `core/**`, Prisma, `.tsx` UI, TypeScript and tests.
- Project skills in `.claude/skills/`: `api-design`, `errors`, `database`, `components`, `typescript` (house conventions with verified templates), `driven-flow`, `spec`, `create-pr`, `prisma-cli`, `prisma-client-api`, `prisma-orm-setup`. Use the Prisma skills rather than memory for Prisma 7 APIs.
- Docs and plans may be written in Vietnamese; code, commit messages, PR titles and the checklist stay in English.
