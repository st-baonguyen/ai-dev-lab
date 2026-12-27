#!/usr/bin/env bash
# Asks for a code review when a turn ends with code that has not been reviewed yet.
#   Stop: saves the branch's diff and tells Claude to run the code-reviewer agent.
#   SubagentStop (code-reviewer): notes that the review is done, if it read the current code.
#   UserPromptSubmit: drops the note when the turn it was for never reached its Stop.
#   By hand, before the turn ends: .claude/hooks/review-code.sh diff   (saves the diff, prints its path)
#   For a review in another session: .claude/hooks/review-code.sh handoff   (the same, and Stop no
#   longer asks about this code; the driven-flow skill reports it if that review never finishes)
# State lives in .claude/review/ (git-ignored), one set of files per branch:
#   code-<branch>.diff       what the reviewer reads
#   code-<branch>.asked      hash of the diff handed to the reviewer
#   code-<branch>.background the reviewer outlived its turn, so its report starts a new one
#   code-<branch>.done       a review finished; the Stop of that turn takes the code as reviewed
#   code-<branch>.seen       hash of the diff that was last reviewed
#   code-<branch>.rounds     review rounds so far; only the driven-flow skill reads and writes it
set -uo pipefail

command -v jq >/dev/null 2>&1 || {
  echo '{"systemMessage": "Code review skipped: jq is not installed (brew install jq)."}'
  exit 0
}

case "${1:-}" in diff | handoff) input='{}' ;; *) input="$(cat)" ;; esac
field() { jq -r "$1 // empty" <<<"$input"; }

cwd="$(field .cwd)"
root="$(git -C "${cwd:-$PWD}" rev-parse --show-toplevel 2>/dev/null)" || exit 0
cd "$root" || exit 0
branch="$(git branch --show-current)"
state=".claude/review/code-$(tr '/' '-' <<<"${branch:-detached}")"
mkdir -p .claude/review

# A new turn. A marker still here belongs to a turn that was interrupted or failed, or to another
# branch, and must not cover code written from now on. The exception is a background reviewer: its
# report also arrives as a prompt, and that turn is the one that fixes what it found.
if [ "$(field .hook_event_name)" = UserPromptSubmit ]; then
  for marker in .claude/review/code-*.done; do
    [ -e "$marker" ] || continue
    if [ -e "${marker%.done}.background" ]; then rm -f "${marker%.done}.background"; else rm -f "$marker"; fi
  done
  exit 0
fi

base="$(git merge-base HEAD origin/main 2>/dev/null || git merge-base HEAD main 2>/dev/null)" || exit 0

# Diff of the working tree, new files included. They are registered in a copy of the index, so
# the real one stays as it is and the diff reads the same before and after a commit.
index="$(mktemp)"
# -p keeps the index's time: git needs it to notice a file edited in the same second.
cp -p "$(git rev-parse --git-path index)" "$index" 2>/dev/null
code=(. ':(exclude)docs' ':(exclude,glob)**/*.md' ':(exclude).claude/review' ':(exclude).claude/worktrees')
GIT_INDEX_FILE="$index" git add -N -- "${code[@]}" 2>/dev/null
diff="$(mktemp)"
trap 'rm -f "$index" "$diff"' EXIT
GIT_INDEX_FILE="$index" git diff --no-ext-diff --no-color "$base" -- "${code[@]}" >"$diff"
hash="$(git hash-object --stdin <"$diff")"

# Only here does the file the reviewer reads change, so it stays put while a review runs.
hand_out() {
  cp "$diff" "$state.diff"
  echo "$hash" >"$state.asked"
  rm -f "$state.background"
}

if [ "${1:-}" = diff ]; then
  hand_out
  echo "$root/$state.diff"
  exit 0
fi

# Only this exact code counts as handed over: no marker may stay behind to cover later code.
if [ "${1:-}" = handoff ]; then
  hand_out
  mv "$state.asked" "$state.seen"
  rm -f "$state.done"
  echo "$root/$state.diff"
  exit 0
fi

# A reviewer that read no diff or an outdated one does not count: the next Stop asks again.
if [ "$(field .hook_event_name)" = SubagentStop ]; then
  if [ "$hash" = "$(cat "$state.asked" 2>/dev/null)" ]; then
    # This exact code was read, whatever happens to the rest of the turn.
    echo "$hash" >"$state.seen"
    mv "$state.asked" "$state.done"
  fi
  exit 0
fi

# The review ran and Claude has dealt with it. Counting its fixes as reviewed ends the loop;
# the pr-reviewer sees them again in the pull request. This comes before the exits below, so the
# marker is used up by the turn it belongs to.
if [ -e "$state.done" ]; then
  echo "$hash" >"$state.seen"
  rm -f "$state.done" "$state.background"
  exit 0
fi

# Another agent still works (perhaps the reviewer itself): its result starts a new turn.
# Shell tasks don't count, or a dev server in the background would switch the review off.
if jq -e 'any(.background_tasks[]?; .type != "shell" and .type != "monitor")' <<<"$input" >/dev/null; then
  [ -e "$state.asked" ] && touch "$state.background"
  exit 0
fi

[ -s "$diff" ] || exit 0
[ "$(field .permission_mode)" = plan ] && exit 0
# On any branch: code reviewed on main and then moved to a feature branch is the same code.
# No `cat | grep -q`: grep stops at the first match, which can fail cat and, with pipefail, the test.
grep -qxF "$hash" .claude/review/code-*.seen 2>/dev/null && exit 0
[ "$(field .stop_hook_active)" = true ] && exit 0

hand_out
jq -n --arg diff "$root/$state.diff" '{
  decision: "block",
  reason: ("This branch has code that has not been reviewed. Run the code-reviewer agent on the diff in \($diff) and give it that path and one sentence on what the change is for. Then check each finding yourself, fix the real ones, and tell the user what the review found, what you fixed and what you left. If the work is only half done or waits for an answer from the user, still run the review, but keep the fixes small.")
}'
