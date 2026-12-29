#!/usr/bin/env bash
# Picks the one label of a PR by fixed rules. No agent runs here and nothing else is written on the
# PR: the review happens before the PR exists, and its result is shown to the user in the chat.
#   After `gh pr create` (PostToolUse on Bash): labels the new PR.
#   By hand:                .claude/hooks/label-pr.sh <number or URL>
#   Before the PR exists:   .claude/hooks/label-pr.sh preview "<PR title>"
#     prints the label the current branch would get; changes nothing.
# feature, task, bug or chore, from the [Kind] tag in the title. t6-need-human-review instead when
# the PR touches a file in SENSITIVE, and only then: size, review rounds and docs do not count.
set -uo pipefail

HUMAN=t6-need-human-review
# Env files in any folder, data (migrations, schema, database roles), sign-in, routing, what the app
# is built from, CI and the dev container, MCP servers. dbhub.toml keeps the database read-only for
# agents.
SENSITIVE='^((.*/)?\.env[^/]*$|prisma/migrations/|docker/postgres/init/|\.github/|\.devcontainer/|(prisma/schema\.prisma|core/auth\.ts|proxy\.ts|package\.json|pnpm-workspace\.yaml|lefthook\.yml|Dockerfile|\.mcp\.json|dbhub\.toml)$)'

command -v jq >/dev/null 2>&1 || { [ "$#" -eq 0 ] || echo "No label: jq is not installed (brew install jq)."; exit 0; }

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

NO_KIND="the title does not start with [Feature], [Task], [Bug] or [Chore]"

# decide <title> <changed files, one per line>
# Sets label (empty: no sensitive file and no kind in the title) and why (" Why: ...", or empty).
decide() {
  local sensitive
  label="$HUMAN"
  why=""
  if [ -z "$2" ]; then
    # Without the list nobody knows whether a sensitive file is in it.
    why=" Why: The list of changed files could not be read."
    return
  fi
  sensitive="$(grep -E "$SENSITIVE" <<<"$2" | sort -u | head -5 | sed 's/.*/`&`/' | paste -sd, - | sed 's/,/, /g')"
  if [ -n "$sensitive" ]; then
    why=" Why: Touches files a person must check: $sensitive."
    return
  fi
  label="$(sed -nE 's/^\[(Feature|Task|Bug|Chore)\] .*/\1/p' <<<"$1" | tr '[:upper:]' '[:lower:]')"
}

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
  decide "${2:-}" "$files"
  if [ -n "$label" ]; then echo "Label: $label.$why"; else echo "No label: $NO_KIND."; fi
  exit 0
fi

now="$(gh pr view "$pr" --json number,title,url,labels 2>/dev/null)" || {
  answer "The PR has no label: gh could not read it. Run .claude/hooks/label-pr.sh $pr once this is fixed."
  exit 0
}
number="$(jq -r .number <<<"$now")"
repo="$(jq -r .url <<<"$now" | sed -E 's#^https://github\.com/([^/]+/[^/]+)/pull/.*#\1#')"

# The name of each changed file, and its name before a rename.
files="$(gh api "repos/$repo/pulls/$number/files?per_page=100" --paginate 2>/dev/null |
  jq -r '.[] | .filename, .previous_filename // empty' 2>/dev/null)" || files=""
decide "$(jq -r .title <<<"$now")" "$files"

# The REST API, because `gh pr edit` fails on gh versions that still ask for classic projects.
labels="repos/$repo/issues/$number/labels"
if [ -n "$label" ]; then
  error="$(gh api -X POST "$labels" -f "labels[]=$label" 2>&1 >/dev/null)" || {
    answer "PR $number should get the label $label, but it could not be added: $error. Run .claude/hooks/label-pr.sh $number to try again.$why"
    exit 0
  }
  result="PR $number labelled $label.$why"
else
  result="PR $number got no label: $NO_KIND. Run .claude/hooks/label-pr.sh $number once the title is fixed."
fi

# One of these labels at a time: drop the others the PR has, also when it gets none.
while IFS= read -r old; do
  [ -z "$old" ] || gh api -X DELETE "$labels/$old" >/dev/null 2>&1 || result="$result The old label $old could not be removed."
done < <(jq -r --arg keep "$label" --arg human "$HUMAN" '.labels[].name | select(. != $keep and IN("feature", "task", "bug", "chore", $human))' <<<"$now")
answer "$result"
