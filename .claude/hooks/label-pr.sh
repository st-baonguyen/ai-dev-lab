#!/usr/bin/env bash
# Labels a PR from the pr-reviewer's verdict (SubagentStop hook for that agent).
# Valid: feature, task, bug or chore, from the [Kind] tag in the title.
# Anything else, a missing verdict included: t6-need-human-review.
# This script decides, not the agent that wrote the code, and a valid verdict is not enough:
# sensitive files, a large diff or an untagged title always go to a person.
set -uo pipefail

HUMAN=t6-need-human-review
MAX_LINES=600
SENSITIVE='^(\.claude/|\.github/|prisma/migrations/|(lefthook\.yml|prisma/schema\.prisma|core/auth\.ts|proxy\.ts|package\.json|Dockerfile)$)'

command -v jq >/dev/null 2>&1 || exit 0
input="$(cat)"
field() { jq -r "$1 // empty" <<<"$input"; }
tell_user() { jq -n --arg m "$1" '{systemMessage: $m}'; }

cwd="$(field .cwd)"
root="$(git -C "${cwd:-$PWD}" rev-parse --show-toplevel 2>/dev/null)" || exit 0
cd "$root" || exit 0
dir=.claude/review

# The agent's own words: its transcript (in auto mode the report is a SubagentHandback call),
# then its last message. Tool results are left out: they hold text written by the PR's author.
transcript="$(field .agent_transcript_path)"
words="$(
  [ -r "$transcript" ] && jq -rR 'fromjson? | select(.type == "assistant") | .message.content | arrays | .[]
    | if .type == "text" then .text elif .name == "SubagentHandback" then .input.message else empty end' "$transcript"
  field .last_assistant_message
)"
verdict="$(grep -E '^[[:space:]>*`]*VERDICT:' <<<"$words" | tail -1 | sed -E 's/^[^{]*//; s/[^}]*$//')"

reasons=()
if jq -e '(.pr | type == "number") and (.valid | type == "boolean") and ((.reasons // []) | type == "array")' <<<"$verdict" >/dev/null 2>&1; then
  number="$(jq -r .pr <<<"$verdict")"
  while IFS= read -r line; do
    [ -n "$line" ] && reasons+=("$line")
  done < <(jq -r '(.reasons // [])[:10][] | tostring | gsub("\\s+"; " ")' <<<"$verdict")
  valid="$(jq -r .valid <<<"$verdict")"
else
  if [ "$(field .stop_hook_active)" != true ]; then
    jq -n '{decision: "block", reason: "Your report has no readable verdict. End it with one line: VERDICT: {\"pr\": <number>, \"valid\": true or false, \"reasons\": [\"...\"]}"}'
    exit 0
  fi
  number="$(cat "$dir/pr-current" 2>/dev/null)"
  reasons+=("The reviewer gave no readable verdict.")
  valid=false
fi

# No saved data: this PR was already labelled, or review-pr.sh never prepared it.
saved="$dir/pr-$number.json"
[ -r "$saved" ] || exit 0
url="$(jq -r .url "$saved")"
now="$(gh pr view "$url" --json title,headRefOid,labels 2>/dev/null)" || {
  tell_user "PR $number was reviewed but gh could not reach GitHub, so it has no label. Run .claude/hooks/review-pr.sh $number to review it again."
  exit 0
}

human() { valid=false; reasons+=("$1"); }

[ "$(jq -r .headRefOid <<<"$now")" = "$(jq -r .headRefOid "$saved")" ] || human "New commits were pushed during the review."

kind="$(jq -r .title <<<"$now" | sed -nE 's/^\[(Feature|Task|Bug|Chore)\] .*/\1/p' | tr '[:upper:]' '[:lower:]')"
[ -n "$kind" ] || human "The title does not start with [Feature], [Task], [Bug] or [Chore]."

# One line per changed file: lines changed, name, name before a rename.
repo="$(sed -E 's#^https://github\.com/([^/]+/[^/]+)/pull/.*#\1#' <<<"$url")"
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

# One verdict label at a time: drop the others the PR has.
edit=(--add-label "$label")
while IFS= read -r old; do
  [ -n "$old" ] && edit+=(--remove-label "$old")
done < <(jq -r --arg keep "$label" --arg human "$HUMAN" '.labels[].name | select(. != $keep and IN("feature", "task", "bug", "chore", $human))' <<<"$now")
gh pr edit "$url" "${edit[@]}" >/dev/null 2>&1 || {
  tell_user "PR $number was reviewed (label: $label) but gh could not change its labels. Run .claude/hooks/review-pr.sh $number to try again."
  exit 0
}
# From here on the agent stopping again must not post twice.
rm -f "$saved" "$dir/pr-$number.diff" "$dir/pr-current"

result="PR $number labelled $label."
{
  if [ "$valid" = true ]; then echo "**Agent review: valid.**"; else echo "**Agent review: needs a person.**"; fi
  echo
  # A zero-width space after @ keeps package names like @prisma/client from pinging anyone.
  for reason in ${reasons[@]+"${reasons[@]}"}; do printf -- '- %s\n' "$reason"; done | sed $'s/@/@\xe2\x80\x8b/g'
  echo
  echo "_Posted by the pr-reviewer agent (Claude Code). A person still decides on the merge._"
} | gh pr comment "$url" --body-file - >/dev/null 2>&1 || result="$result The comment with the reasons could not be posted."
tell_user "$result"
