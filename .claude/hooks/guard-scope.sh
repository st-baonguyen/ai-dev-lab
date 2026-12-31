#!/usr/bin/env bash
# PreToolUse guard for the Edit, Write and NotebookEdit tools: keeps edits inside what was agreed.
#   1. A migration that is already on main is never edited.
#   2. The test-writer agent writes only in tests/ and e2e/.
#   3. When the branch's plan (docs/plans/<branch>.md) has a ```scope block, a file the block does
#      not list is blocked. The plan itself and the state files in .claude/review/ can always be
#      edited.
#   4. When that block names a spec ("spec: docs/specs/FEAT-02-x.md"), tests/ and e2e/ belong to
#      the test-writer agent: nobody else edits them, and the block does not have to list them.
#      A spec that is not on main yet (a quick spec) is part of the change and needs no line of
#      its own. A spec that is on main was approved there, and is blocked unless the block lists it.
# A plan without a scope block (older plans, small changes) adds no limit.
# A line of the block is a path from the repo root; * matches anything, a trailing / the folder.
# By hand: .claude/hooks/guard-scope.sh check   lists the files changed on this branch that the
#   block does not list. The hook cannot see a file written through Bash; this does. Exit 1 if any.
# Exit 0 = allow, exit 2 = block (stderr is shown to the agent).
set -uo pipefail

# Without jq the input can't be read: block every edit instead of letting them all through.
command -v jq >/dev/null 2>&1 || {
  echo "Blocked by .claude/hooks/guard-scope.sh: jq is not installed, so this edit can't be checked. Ask the user to install it: brew install jq" >&2
  exit 2
}

block() {
  echo "Blocked by .claude/hooks/guard-scope.sh: $1" >&2
  exit 2
}

lower() { tr '[:upper:]' '[:lower:]' <<<"$1"; }

# Reads the plan of the repo's current branch: sets plan_rel, scope (the block's lines) and spec.
read_plan() {
  local branch
  plan_rel='' scope='' spec=''
  branch="$(git -C "$root" branch --show-current 2>/dev/null)"
  [ -n "$branch" ] || return 1
  plan_rel="docs/plans/$(tr '/' '-' <<<"$branch").md"
  [ -f "$root/$plan_rel" ] || return 1
  scope="$(awk '
    /^[[:space:]]*```scope[[:space:]]*$/ { on = 1; next }
    on && /^[[:space:]]*```/ { exit }
    on { sub(/^[[:space:]]+/, ""); sub(/[[:space:]]+$/, ""); if ($0 != "" && $0 !~ /^#/) print }
  ' "$root/$plan_rel")"
  [ -n "$scope" ] || return 1
  spec="$(sed -nE 's/^spec:[[:space:]]*//p' <<<"$scope" | head -1)"
  scope="$(grep -vE '^spec:' <<<"$scope")"
  return 0
}

main_base() {
  git -C "$root" merge-base HEAD origin/main 2>/dev/null || git -C "$root" merge-base HEAD main 2>/dev/null
}

is_spec() { [ -n "$spec" ] && [ "$(lower "$1")" = "$(lower "$spec")" ]; }

# own_spec <path>: the path is the spec of this change, and the spec is not on main yet.
own_spec() {
  local base
  is_spec "$1" || return 1
  base="$(main_base)" || return 0
  ! git -C "$root" cat-file -e "$base:$spec" 2>/dev/null
}

# Any case: macOS finds Tests/a.test.ts when asked for tests/a.test.ts.
is_test() {
  case "$(lower "$1")" in tests/* | e2e/*) return 0 ;; esac
  return 1
}

in_scope() {
  local path pattern re
  path="$(lower "$1")"
  while IFS= read -r pattern; do
    [ -z "$pattern" ] && continue
    case "$pattern" in */) pattern="$pattern*" ;; esac
    # The pattern as a regular expression: everything literal ([locale] too), except *.
    re="^$(lower "$pattern" | sed -E 's/[][\.()+?^$|{}]/\\&/g; s/\*+/.*/g')\$"
    [[ "$path" =~ $re ]] && return 0
  done <<<"$scope"
  return 1
}

if [ "${1:-}" = check ]; then
  root="$(git rev-parse --show-toplevel 2>/dev/null)" || { echo "guard-scope: not in a git repository" >&2; exit 2; }
  if ! read_plan; then
    echo "guard-scope check: the plan of this branch has no scope block, nothing to check"
    exit 0
  fi
  base="$(main_base)" || { echo "guard-scope: no main branch to compare with" >&2; exit 2; }
  outside=0
  while IFS= read -r rel; do
    [ -z "$rel" ] && continue
    [ "$rel" = "$plan_rel" ] && continue
    if [ -n "$spec" ] && is_test "$rel"; then continue; fi
    own_spec "$rel" && continue
    in_scope "$rel" && continue
    outside=$((outside + 1))
    echo "  $rel"
  done < <(
    cd "$root" && {
      # Without rename detection, so that a file moved out of a folder is listed under its old path too.
      git -c core.quotepath=off diff --name-only --no-renames "$base"
      git -c core.quotepath=off ls-files --others --exclude-standard
    } | sort -u
  )
  if [ "$outside" -gt 0 ]; then
    echo "guard-scope check: $outside file(s) changed outside the scope block of $plan_rel"
    exit 1
  fi
  echo "guard-scope check: ok, every changed file is in the scope block of $plan_rel"
  exit 0
fi

input="$(cat)"
file="$(jq -r '.tool_input | (.file_path // .notebook_path) // empty' <<<"$input")"
[ -z "$file" ] && exit 0
agent="$(jq -r '.agent_type // empty' <<<"$input")"
case "$file" in /*) ;; *) file="$(jq -r '.cwd // empty' <<<"$input")/$file" ;; esac

# The repo the file is in, found from its nearest folder that exists (the file may be new).
dir="$(dirname "$file")"
while [ ! -d "$dir" ] && [ "$dir" != / ] && [ "$dir" != . ]; do dir="$(dirname "$dir")"; done
root="$(git -C "$dir" rev-parse --show-toplevel 2>/dev/null)" || exit 0
real="$(cd "$dir" && pwd -P)"
rel="$real${file#"$dir"}"
rel="${rel#"$root"/}"
case "$rel" in /*) exit 0 ;; esac

# 1. Migrations on main
case "$(lower "$rel")" in
  prisma/migrations/*)
    base="$(main_base)"
    if [ -n "$base" ] && git -C "$root" cat-file -e "$base:$rel" 2>/dev/null; then
      block "'$rel' is a migration that is already on main. Never edit it: add a new migration."
    fi
    ;;
esac

# 2. The test-writer agent
if [ "$agent" = test-writer ] && ! is_test "$rel"; then
  block "the test-writer agent writes only in tests/ and e2e/, and '$rel' is neither. Say in your report what you need instead of writing it."
fi

# State files of the review flow are git-ignored and never part of a change.
case "$(lower "$rel")" in .claude/review/*) exit 0 ;; esac

read_plan || exit 0
[ "$rel" = "$plan_rel" ] && exit 0

# 4. Tests of a change with a spec
if [ -n "$spec" ] && is_test "$rel"; then
  [ "$agent" = test-writer ] && exit 0
  block "'$rel' is a test of a change with a spec ($spec), and only the test-writer agent edits those. If the test is wrong, send it back to that agent with the reason. If the spec is wrong, that is a gap: ask the user."
fi

# 3. Files outside the plan
own_spec "$rel" && exit 0
in_scope "$rel" && exit 0
if is_spec "$rel"; then
  block "'$rel' is the spec of this change and it is already on main, where it was approved. It changes only with the user's answer: ask, and then add it to the scope block of $plan_rel."
fi
block "'$rel' is not in the scope block of $plan_rel. If it is a small file that has to change along with the plan (a type, an import), add it to that block and name it in the report as a deviation. Otherwise this is a gap: stop and ask the user."
