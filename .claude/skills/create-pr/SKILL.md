---
name: create-pr
description: Suggest the commit message, PR title, PR description and labels, then commit and open a GitHub pull request the team's way. Commits use Conventional Commits "type(scope): subject" (e.g. "feat(checkout): support Apple Pay"); the PR title uses "[Feature] Add Apple Pay support to checkout" style; the description is filled from .github/pull_request_template.md; only a base-branch label (develop/staging) is attached here, because a hook adds feature/task/bug/chore or t6-need-human-review after the PR is opened. Use this whenever the user wants to commit, write or suggest a commit message, open/create/raise a PR or pull request, write a PR title or description, label a PR, or says things like "tạo PR", "commit giúp mình", "gợi ý commit message", "viết mô tả PR", "đẩy code lên và tạo PR", even if they don't mention the format or labels.
---

# create-pr

Turn the current branch's work into a clean commit and a well-formed GitHub PR. The team wants every commit and PR to look the same so history is scannable and PRs can be filtered by label. So: **suggest first, let the user confirm, then act.** Committing, pushing and opening a PR are visible to other people, so never do them before the user has seen the exact text. One exception: in the `driven-flow` skill the approved plan is that confirmation (its step 6), and the user reads the texts afterwards.

Reply in the language the user writes in (often Vietnamese), but write commit messages, PR titles and labels in English. Write the PR description in the language of the PR template (English if the template has no clear language).

## Workflow

### 1. Look at what changed

Run these (read-only) to understand the work:

```bash
git status --short
git branch --show-current
git diff --stat HEAD            # uncommitted work
git log --oneline <base>..HEAD  # commits already on the branch
git diff <base>...HEAD --stat   # what the PR will contain
```

- Work out the **base branch**: use what the user said; otherwise the repo default (`gh repo view --json defaultBranchRef -q .defaultBranchRef.name`). If the repo has several long-lived branches (develop / staging / main) and the user didn't say, ask which one to target — it decides whether there is a base-branch label.
- If there are uncommitted changes, decide with the user whether they belong in this commit. Stage specific files rather than `git add -A`, and never stage secrets (`.env*`, credentials, keys). If there is nothing to commit and no commits ahead of base, say so and stop.
- If you wrote or changed code in this same turn, run `pnpm format` and `pnpm lint --max-warnings 0` first (the pre-commit hook rewrites files, and code that changes after the review counts as not reviewed). Then run `.claude/hooks/review-code.sh diff`, give the first path it prints to the `code-reviewer` agent, and fix its real findings before you commit. If you fixed something, run `pnpm format` again and then `.claude/hooks/review-code.sh handoff`, or the `Stop` hook asks for another review. That hook only asks for it when the turn ends, which is too late if the PR is opened first. Skip this when the code has not changed since the `driven-flow` skill last ran `review-code.sh handoff`.
- In a change with a spec, the `driven-flow` skill has already committed the plan and the tests locally, in that order. Leave those commits as they are and do not squash them: the order is the proof that the tests came first. What is left to commit is the implementation, with no file from `tests/` or `e2e/` in it.
- Read the actual diff when the stat isn't enough to name the scope or explain the _why_.

### 2. Suggest the commit message

Format: `type(scope): subject`

| type       | use for                               |
| ---------- | ------------------------------------- |
| feat       | new user-facing capability            |
| fix        | bug fix                               |
| refactor   | restructure without behavior change   |
| perf       | performance improvement               |
| docs       | documentation only                    |
| test       | adding/fixing tests                   |
| style      | formatting, no logic change           |
| build / ci | build system, dependencies, pipelines |
| chore      | tooling, config, housekeeping         |

Rules: subject is lowercase, imperative ("add", not "added"), no trailing period, ideally ≤ 72 chars total. `scope` is the module/feature/area touched (`checkout`, `api`, `auth`) — short, one word if possible; omit the parentheses when no scope fits. Describe the intent, not the file list.

```
feat(checkout): support Apple Pay
fix(api): handle timeout when calling payment gateway
```

Offer 1 best suggestion plus 1–2 alternatives when the type or scope is genuinely ambiguous. If the change mixes unrelated concerns (e.g. a feature plus an unrelated dependency bump), suggest splitting into separate commits. Add a body only when the _why_ isn't obvious from the subject. Mark breaking changes with `!` (`feat(api)!: ...`) and a `BREAKING CHANGE:` footer.

### 3. Suggest the PR title

The PR title uses a different style from the commit message: a readable sentence led by a bracketed kind tag, not `type(scope):`.

Format: `[Kind] Subject`

- `Kind` is one of `Feature`, `Bug`, `Task`, `Chore` — it decides the PR's kind label (step 5), so a title without it gets no kind label.
- `Subject` starts with a capital letter, uses the imperative ("Add", "Fix", "Update"), says what the PR delivers in plain words, and has no trailing period. No scope in parentheses. Keep the whole title under ~72 characters.

```
[Feature] Add Apple Pay support to checkout
[Bug] Fix timeout when calling payment gateway
[Chore] Update eslint and prettier config
[Task] Refactor checkout state handling
```

With a single commit, derive the title from it; with several, write one title that covers the whole PR using the dominant kind. The kind label is taken from this tag later, so choose it with care.

### 4. Write the PR description from the template

Read `.github/pull_request_template.md` (also try `.github/PULL_REQUEST_TEMPLATE.md`, `docs/pull_request_template.md` and the repo root). Keep every heading and checkbox from the template in its original order, and fill each section from the real diff and commits — don't invent test results or tick checklist boxes you haven't verified (leave unverified boxes unchecked and tell the user). Link issues the work closes (`Closes #123`) when a number appears in the branch name or commits. Templates often put guidance under a heading as HTML comments or `>` quote lines ("Describe what it implement"): replace that guidance with your content, but keep notes that apply to the whole section (like a "Note: developer is responsible for…" line under Checklist). Where the template has link placeholders such as `[Task/Bug URL]()`, fill in a real URL if the branch, commits or the user gave one, otherwise leave the placeholder for the author. Write "N/A" for sections that don't apply (e.g. Screenshots for a backend-only change).

Keep the description short: a few plain sentences a reviewer can read in a minute. Put no file links or file paths in it, the plan file included; the reviewer has the diff. Name areas in words instead ("the error skill and the service template"). In the Plan section, say how to verify. The plan file itself is still committed with the PR.

Write no dates or times in the description, also when the plan or a commit has one: "approved", not "approved on <date>".

Long checklists (performance, security, UI/UX…) are the author's attestation, not yours. Tick only what you actually observed in this session (for example tests you ran, or a diff that plainly contains no secrets); leave everything else unchecked and mention to the user that they still need to go through it.

If no template exists, say so, and use this minimal structure instead (then offer to save it as `.github/pull_request_template.md`):

```markdown
## Summary

## Changes

## How to test

## Checklist
```

### 5. Pick the labels

You attach only the **base-branch label**, when the PR targets `develop` or `staging`. Never attach a kind label or `t6-need-human-review` yourself: right after `gh pr create`, a hook runs `.claude/hooks/label-pr.sh`, which adds one of them by fixed rules. A PR with neither was opened outside Claude Code or has no `[Kind]` in its title: fix the title if needed, then run that script with the PR number.

**Kind** (derived from the commit type; it becomes the `[Kind]` tag of the PR title, and the label if no rule asks for a person):

| Label   | Color   | Use for types                                                                     |
| ------- | ------- | --------------------------------------------------------------------------------- |
| feature | #0e8a16 | feat                                                                              |
| task    | #0e8a16 | refactor, perf, test, docs — planned work that is neither a new feature nor a fix |
| bug     | #d93f0b | fix                                                                               |
| chore   | #bfd4f2 | chore, build, ci, style                                                           |

**Base-branch label**:

| Target branch | Label   | Color   |
| ------------- | ------- | ------- |
| develop       | develop | #1d76db |
| staging, stg  | staging | #5319e7 |

Any other target branch (`main`, `master`, release/*, feature branches) gets no label here. If the type mapping is unclear (e.g. a `docs` change that the team treats as a chore), pick the closest one and mention the alternative in your suggestion.

### 6. Confirm, then execute

Show the user one compact summary and wait for a yes (they may edit any part). When the commit and the PR come from the `driven-flow` skill, the approved plan is the yes: go straight to "After approval", and the user reads these texts on the PR and in the report that follows the green CI run:

- commit message (and which files get staged), and the commits already on the branch if there are any
- base ← head branches
- PR title (`[Kind] Subject`)
- PR description (full text)
- base-branch label, if any, and the label the hook will add with its reasons, as printed by `.claude/hooks/label-pr.sh preview "<PR title>"`
- the result of the code review, if the user has not seen it yet: nothing of it is posted on the PR

After approval:

1. Write the message to a temp file and commit with `git commit -F <file>`. Not `-m`: the agent guard reads the whole command, so a message that mentions an env file would be blocked.
2. Push the branch if it isn't on the remote: `git push -u origin <branch>`.
3. Only with a base-branch label: ensure it exists with the right color (idempotent — creates or updates):
   ```bash
   bash <skill-dir>/scripts/ensure-labels.sh develop
   ```
   `<skill-dir>` is this skill's folder (`.claude/skills/create-pr`).
4. Write the description to a temp file and create the PR:
   ```bash
   gh pr create --base <base> --title "<title>" --body-file <file>   # plus --label <base-label> for develop/staging
   ```
5. Report the PR URL and what the hook answered: the label and the reasons. Post no comment on the PR. If `gh` isn't installed or authenticated, give the user the title, body and labels to paste and say what to run (`gh auth login`).

If the user only asked for a commit message or PR text ("gợi ý thôi"), stop after step 4 and don't touch git or GitHub.
