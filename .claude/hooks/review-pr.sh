#!/usr/bin/env bash
# Asks for a PR review right after `gh pr create` (PostToolUse on Bash).
# By hand, to review a PR again: .claude/hooks/review-pr.sh <number or URL>
# Saves the PR's data and diff in .claude/review/ for the pr-reviewer agent, which has no shell.
# label-pr.sh adds the label when that agent finishes.
set -uo pipefail

hooks="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [ "$#" -gt 0 ]; then
  pr="$1"
  cwd="$PWD"
  answer() { echo "$1"; }
else
  command -v jq >/dev/null 2>&1 || exit 0
  input="$(cat)"
  # The `if` filter in settings.json is best effort, so check the command here too.
  grep -qE 'gh[[:space:]]+pr[[:space:]]+create' <<<"$(jq -r '.tool_input.command // empty' <<<"$input")" || exit 0
  pr="$(jq -r '.tool_response.stdout? // empty' <<<"$input" | grep -oE 'https://github\.com/[^/[:space:]]+/[^/[:space:]]+/pull/[0-9]+' | tail -1)"
  [ -n "$pr" ] || exit 0
  cwd="$(jq -r '.cwd // empty' <<<"$input")"
  answer() { jq -n --arg text "$1" '{hookSpecificOutput: {hookEventName: "PostToolUse", additionalContext: $text}}'; }
fi

root="$(git -C "${cwd:-$PWD}" rev-parse --show-toplevel 2>/dev/null)" || exit 0
cd "$root" || exit 0
dir=.claude/review
mkdir -p "$dir"

data="$(gh pr view "$pr" --json number,title,body,url,headRefName,headRefOid,baseRefName,labels 2>/dev/null)" || {
  answer "The PR review could not start: gh could not read the PR. Its labels were not changed. Tell the user, and run .claude/hooks/review-pr.sh $pr once this is fixed."
  exit 0
}
number="$(jq -r .number <<<"$data")"
gh pr diff "$pr" >"$dir/pr-$number.diff" 2>/dev/null
diff_read=$?
# preparedAt: label-pr.sh ignores anything the agent wrote before this.
jq '. + {preparedAt: (now | todate)}' <<<"$data" >"$dir/pr-$number.json"
echo "$number" >"$dir/pr-current"

# GitHub gives no diff for a very large PR. Nobody can review it here, so it goes to a person now.
if [ "$diff_read" -ne 0 ]; then
  verdict="$(jq -c '{pr: .number, head: .headRefOid, valid: false, reasons: ["The diff could not be read from GitHub (too large, or a failed request), so no agent reviewed this PR."]}' <<<"$data")"
  result="$(jq -n --arg cwd "$root" --arg m "VERDICT: $verdict" '{cwd: $cwd, last_assistant_message: $m}' |
    "$hooks/label-pr.sh" | jq -r '.systemMessage // empty')"
  rm -f "$dir/pr-$number.json" "$dir/pr-$number.diff" "$dir/pr-current"
  answer "PR $number was not reviewed: gh could not read its diff. $result Do not run the pr-reviewer agent. Tell the user; .claude/hooks/review-pr.sh $number tries again."
  exit 0
fi

tree="The files in the working tree are the PR's version."
if [ "$(jq -r .headRefOid <<<"$data")" != "$(git rev-parse HEAD)" ] || [ -n "$(git status --porcelain)" ]; then
  tree="The working tree is NOT the PR's version (another commit, or files that were not committed), so the diff decides: a file that is on disk but not in the PR counts as missing."
fi

answer "Run the pr-reviewer agent on PR $number now. Tell it: PR data (title, body, branches) is in $root/$dir/pr-$number.json, the diff is in $root/$dir/pr-$number.diff. $tree When it finishes, a hook labels the PR and posts a comment: do not add, change or remove labels yourself, except t6-need-human-review after a third review round (driven-flow skill). Then read the labels with gh pr view $number --json labels and tell the user the result."
