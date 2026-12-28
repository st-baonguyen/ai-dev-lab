#!/usr/bin/env bash
# Picks the one label of a PR by fixed rules. No agent runs here and nothing else is written on the
# PR: the review happens before the PR exists, and its result is shown to the user in the chat.
#   After `gh pr create` (PostToolUse on Bash): labels the new PR.
#   By hand:                .claude/hooks/label-pr.sh <number or URL>
#   Before the PR exists:   .claude/hooks/label-pr.sh preview "<PR title>"
#     prints the label the current branch would get; changes nothing.
# feature, task, bug or chore, from the [Kind] tag in the title. t6-need-human-review instead when
# one of the rules below asks for a person.
set -uo pipefail

HUMAN=t6-need-human-review
MAX_LINES=600
MAX_ROUNDS=3
# Data, sign-in and routing, then what the app is built from, then the repo's own guards.
# AGENTS.md is loaded through CLAUDE.md; dbhub.toml and docker/postgres/init/ keep the database
# read-only for agents.
SENSITIVE='^(prisma/migrations/|docker/postgres/init/|\.claude/|\.github/|\.devcontainer/|(prisma/schema\.prisma|core/auth\.ts|proxy\.ts|package\.json|pnpm-lock\.yaml|pnpm-workspace\.yaml|Dockerfile|lefthook\.yml|eslint\.config\.[a-z]+|vitest\.config\.[a-z]+|dbhub\.toml|\.mcp\.json|CLAUDE\.md|AGENTS\.md)$)'

command -v jq >/dev/null 2>&1 || { [ "$#" -eq 0 ] || echo "No label: jq is not installed (brew install jq)."; exit 0; }
hooks="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

cwd="$PWD"
pr="${1:-}"
answer() { echo "$1"; }
if [ "$#" -eq 0 ]; then
  input="$(cat)"
  # The `if` filter in settings.json is best effort, so check the command here too.
  grep -qE 'gh[[:space:]]+pr[[:space:]]+create' <<<"$(jq -r '.tool_input.command // empty' <<<"$input")" || exit 0
  pr="$(jq -r '.tool_response.stdout? // empty' <<<"$input" | grep -oE 'https://github\.com/[^/[:space:]]+/[^/[:space:]]+/pull/[0-9]+' | tail -1)"
  [ -n "$pr" ] || exit 0
  cwd="$(jq -r '.cwd // empty' <<<"$input")"
  answer() { jq -n --arg text "$1 Tell the user." '{hookSpecificOutput: {hookEventName: "PostToolUse", additionalContext: $text}}'; }
fi

root="$(git -C "${cwd:-$PWD}" rev-parse --show-toplevel 2>/dev/null)" || exit 0
cd "$root" || exit 0

reasons=()
human() { reasons+=("$1"); }

# decide <title> <branch> <changed files, one per line> <changed lines> [<commit>]
decide() {
  local kind sensitive rounds
  kind="$(sed -nE 's/^\[(Feature|Task|Bug|Chore)\] .*/\1/p' <<<"$1" | tr '[:upper:]' '[:lower:]')"
  [ -n "$kind" ] || human "The title does not start with [Feature], [Task], [Bug] or [Chore]."

  if [ -n "$3" ]; then
    sensitive="$(grep -E "$SENSITIVE" <<<"$3" | sort -u | head -5 | sed 's/.*/`&`/' | paste -sd, - | sed 's/,/, /g')"
    [ -z "$sensitive" ] || human "Touches files a person must check: $sensitive."
    [ "$4" -le "$MAX_LINES" ] || human "Large diff: $4 changed lines (limit $MAX_LINES, lockfile not counted)."
  else
    human "The list of changed files could not be read."
  fi

  rounds="$(cat ".claude/review/code-$(tr '/' '-' <<<"$2").rounds" 2>/dev/null)"
  [[ "$rounds" =~ ^[0-9]+$ ]] || rounds=0
  [ "$rounds" -lt "$MAX_ROUNDS" ] || human "The local review took $rounds rounds."
  "$hooks/review-code.sh" status ${5:+"$5"} || human "This code was not reviewed in this checkout, or it changed after the review."

  if [ "${#reasons[@]}" -eq 0 ]; then label="$kind"; else label="$HUMAN"; fi
}

# " Why: a b", or nothing for a kind label.
why() { [ "${#reasons[@]}" -eq 0 ] || printf ' Why: %s' "${reasons[*]}"; }

if [ "$pr" = preview ]; then
  base="$(git merge-base HEAD origin/main 2>/dev/null || git merge-base HEAD main 2>/dev/null)" || {
    echo "No preview: the branch has no common commit with main."
    exit 1
  }
  # New files count too: register them in a copy of the index, as review-code.sh does.
  index="$(mktemp)"
  trap 'rm -f "$index"' EXIT
  cp -p "$(git rev-parse --git-path index)" "$index" 2>/dev/null
  GIT_INDEX_FILE="$index" git add -A -- . 2>/dev/null
  files="$(GIT_INDEX_FILE="$index" git -c core.quotePath=false diff --cached --no-ext-diff --no-renames --name-only "$base")"
  lines="$(GIT_INDEX_FILE="$index" git diff --cached --no-ext-diff -M --numstat "$base" -- . ':(exclude)pnpm-lock.yaml' | awk '{ n += $1 + $2 } END { print n + 0 }')"
  decide "${2:-}" "$(git branch --show-current)" "$files" "$lines"
  echo "Label: $label.$(why)"
  exit 0
fi

now="$(gh pr view "$pr" --json number,title,url,headRefName,headRefOid,labels 2>/dev/null)" || {
  answer "The PR has no label: gh could not read it. Run .claude/hooks/label-pr.sh $pr once this is fixed."
  exit 0
}
number="$(jq -r .number <<<"$now")"
repo="$(jq -r .url <<<"$now" | sed -E 's#^https://github\.com/([^/]+/[^/]+)/pull/.*#\1#')"

# One line per changed file: lines changed, name, name before a rename.
files="$(gh api "repos/$repo/pulls/$number/files?per_page=100" --paginate 2>/dev/null |
  jq -r '.[] | [.additions + .deletions, .filename, .previous_filename // ""] | @tsv' 2>/dev/null)" || files=""
decide "$(jq -r .title <<<"$now")" "$(jq -r .headRefName <<<"$now")" \
  "$(cut -f2,3 <<<"$files" | tr '\t' '\n' | grep .)" \
  "$(awk -F'\t' '$2 != "pnpm-lock.yaml" { n += $1 } END { print n + 0 }' <<<"$files")" \
  "$(jq -r .headRefOid <<<"$now")"

# The REST API, because `gh pr edit` fails on gh versions that still ask for classic projects.
labels="repos/$repo/issues/$number/labels"
error="$(gh api -X POST "$labels" -f "labels[]=$label" 2>&1 >/dev/null)" || {
  answer "PR $number should get the label $label, but it could not be added: $error. Run .claude/hooks/label-pr.sh $number to try again.$(why)"
  exit 0
}
result="PR $number labelled $label.$(why)"

# One of these labels at a time: drop the others the PR has.
while IFS= read -r old; do
  [ -z "$old" ] || gh api -X DELETE "$labels/$old" >/dev/null 2>&1 || result="$result The old label $old could not be removed."
done < <(jq -r --arg keep "$label" --arg human "$HUMAN" '.labels[].name | select(. != $keep and IN("feature", "task", "bug", "chore", $human))' <<<"$now")
answer "$result"
