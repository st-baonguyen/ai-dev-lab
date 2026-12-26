#!/usr/bin/env bash
# Labels a PR from the pr-reviewer's verdict (SubagentStop hook for that agent).
# Valid: feature, task, bug or chore, from the [Kind] tag in the title.
# Anything else, a missing verdict included: t6-need-human-review.
# This script decides, not the agent that wrote the code, and a valid verdict is not enough:
# sensitive files, a large diff or an untagged title always go to a person.
set -uo pipefail

HUMAN=t6-need-human-review
MAX_LINES=600
# Data, sign-in and routing, then what the app is built from, then the repo's own guards.
# AGENTS.md is loaded through CLAUDE.md; dbhub.toml and docker/postgres/init/ keep the database
# read-only for agents.
SENSITIVE='^(prisma/migrations/|docker/postgres/init/|\.claude/|\.github/|\.devcontainer/|(prisma/schema\.prisma|core/auth\.ts|proxy\.ts|package\.json|pnpm-lock\.yaml|pnpm-workspace\.yaml|Dockerfile|lefthook\.yml|eslint\.config\.[a-z]+|vitest\.config\.[a-z]+|dbhub\.toml|\.mcp\.json|CLAUDE\.md|AGENTS\.md)$)'

command -v jq >/dev/null 2>&1 || exit 0
input="$(cat)"
field() { jq -r "$1 // empty" <<<"$input"; }
tell_user() { jq -n --arg m "$1" '{systemMessage: $m}'; }

cwd="$(field .cwd)"
root="$(git -C "${cwd:-$PWD}" rev-parse --show-toplevel 2>/dev/null)" || exit 0
cd "$root" || exit 0
dir=.claude/review

# The PR under review. None: it was already labelled, or review-pr.sh never prepared one.
number="$(cat "$dir/pr-current" 2>/dev/null)"
saved="$dir/pr-$number.json"
[ -r "$saved" ] || exit 0
url="$(jq -r .url "$saved")"
repo="$(sed -E 's#^https://github\.com/([^/]+/[^/]+)/pull/.*#\1#' <<<"$url")"

# The verdict is the last line of the agent's report. The report is its last message or, in auto
# mode, its last SubagentHandback call since this review was prepared: an agent that is continued
# keeps its transcript, and an earlier verdict must not count for new code.
verdict_in() { grep -v '^[[:space:]]*$' | tail -1 | grep -E '^[[:space:]*`]*VERDICT:' | sed -E 's/^[^{]*//; s/[^}]*$//'; }
verdict="$(field .last_assistant_message | verdict_in)"
transcript="$(field .agent_transcript_path)"
if [ -z "$verdict" ] && [ -r "$transcript" ]; then
  verdict="$(jq -nrR --arg since "$(jq -r .preparedAt "$saved")" '[inputs | fromjson?
    | select(.type == "assistant" and (.timestamp // "") > $since) | .message.content | arrays | .[]
    | select(.type == "tool_use" and .name == "SubagentHandback") | .input.message] | last // empty' "$transcript" | verdict_in)"
fi

reasons=()
if jq -e '(.pr | type == "number") and (.head | type == "string") and (.valid | type == "boolean") and ((.reasons // []) | type == "array")' <<<"$verdict" >/dev/null 2>&1; then
  reviewed="$(jq -r .pr <<<"$verdict")"
  if [ "$reviewed" != "$number" ]; then
    tell_user "The reviewer's verdict is for PR $reviewed but PR $number was being reviewed, so nothing was labelled. Run .claude/hooks/review-pr.sh for each PR, one at a time."
    exit 0
  fi
  # Another review of this PR was prepared while this one ran: only the newer one may label it.
  if [ "$(jq -r .head <<<"$verdict")" != "$(jq -r .headRefOid "$saved")" ]; then
    tell_user "A review of PR $number was ignored: it was not for the commit under review. If no other review is running, run .claude/hooks/review-pr.sh $number."
    exit 0
  fi
  while IFS= read -r line; do
    [ -n "$line" ] && reasons+=("$line")
  done < <(jq -r '(.reasons // [])[:10][] | tostring | gsub("\\s+"; " ")' <<<"$verdict")
  valid="$(jq -r .valid <<<"$verdict")"
else
  if [ "$(field .stop_hook_active)" != true ]; then
    jq -n '{decision: "block", reason: "Your report has no readable verdict. End it with one line: VERDICT: {\"pr\": <number>, \"head\": \"<headRefOid from the PR data>\", \"valid\": true or false, \"reasons\": [\"...\"]}"}'
    exit 0
  fi
  reasons+=("The reviewer gave no readable verdict.")
  valid=false
fi

now="$(gh pr view "$url" --json title,headRefOid,labels 2>/dev/null)" || {
  tell_user "PR $number was reviewed but gh could not reach GitHub, so it has no label. Run .claude/hooks/review-pr.sh $number to review it again."
  exit 0
}

human() { valid=false; reasons+=("$1"); }

[ "$(jq -r .headRefOid <<<"$now")" = "$(jq -r .headRefOid "$saved")" ] || human "New commits were pushed during the review."

kind="$(jq -r .title <<<"$now" | sed -nE 's/^\[(Feature|Task|Bug|Chore)\] .*/\1/p' | tr '[:upper:]' '[:lower:]')"
[ -n "$kind" ] || human "The title does not start with [Feature], [Task], [Bug] or [Chore]."

# One line per changed file: lines changed, name, name before a rename.
if files="$(gh api "repos/$repo/pulls/$number/files?per_page=100" --paginate 2>/dev/null |
  jq -r '.[] | [.additions + .deletions, .filename, .previous_filename // ""] | @tsv' 2>/dev/null)" && [ -n "$files" ]; then
  sensitive="$(cut -f2,3 <<<"$files" | tr '\t' '\n' | grep -E "$SENSITIVE" | sort -u | head -5 | sed 's/.*/`&`/' | paste -sd, - | sed 's/,/, /g')"
  [ -z "$sensitive" ] || human "Touches files a person must check: $sensitive."
  lines="$(awk -F'\t' '$2 != "pnpm-lock.yaml" { n += $1 } END { print n + 0 }' <<<"$files")"
  [ "$lines" -le "$MAX_LINES" ] || human "Large diff: $lines changed lines (limit $MAX_LINES, lockfile not counted)."
else
  human "The list of changed files could not be read."
fi

if [ "$valid" = true ]; then label="$kind"; else label="$HUMAN"; fi

# The REST API, because `gh pr edit` fails on gh versions that still ask for classic projects.
labels="repos/$repo/issues/$number/labels"
error="$(gh api -X POST "$labels" -f "labels[]=$label" 2>&1 >/dev/null)" || {
  tell_user "PR $number was reviewed (label: $label) but the label could not be added: $error. Run .claude/hooks/review-pr.sh $number to try again."
  exit 0
}
result="PR $number labelled $label."

# One verdict label at a time: drop the others the PR has.
while IFS= read -r old; do
  [ -z "$old" ] || gh api -X DELETE "$labels/$old" >/dev/null 2>&1 || result="$result The old label $old could not be removed."
done < <(jq -r --arg keep "$label" --arg human "$HUMAN" '.labels[].name | select(. != $keep and IN("feature", "task", "bug", "chore", $human))' <<<"$now")

# From here on the agent stopping again must not post twice.
rm -f "$saved" "$dir/pr-$number.diff" "$dir/pr-current"

{
  if [ "$valid" = true ]; then echo "**Agent review: valid.**"; else echo "**Agent review: needs a person.**"; fi
  echo
  # A zero-width space after @ keeps package names like @prisma/client from pinging anyone.
  for reason in ${reasons[@]+"${reasons[@]}"}; do printf -- '- %s\n' "$reason"; done | sed $'s/@/@\xe2\x80\x8b/g'
  echo
  echo "_Posted by the pr-reviewer agent (Claude Code). A person still decides on the merge._"
} | gh pr comment "$url" --body-file - >/dev/null 2>&1 || result="$result The comment with the reasons could not be posted."
tell_user "$result"
