#!/usr/bin/env bash
# Removes the worktrees of merged tasks, each with its database and its local branch.
# Usage: scripts/worktree-prune.sh          lists what would go, what stays and why
#        scripts/worktree-prune.sh --yes    removes it
# The branch on GitHub stays. Ignored files in the worktree (packages, its env file) go with it.
set -euo pipefail
. "$(dirname "$0")/worktree-common.sh"

apply=false
case "$#:${1:-}" in
  0:) ;;
  1:--yes) apply=true ;;
  *) die "usage: scripts/worktree-prune.sh [--yes]" ;;
esac
need_host
root="$(main_root)" || die "not in a git repository"
git -C "$root" fetch --quiet origin main || die "could not fetch origin/main"
"$apply" && need_db

# why_kept <dir>: prints why the worktree stays, and nothing when it can go.
why_kept() {
  local dir="$1" branch changes tip port
  # A plain folder in here belongs to the main checkout, and git would answer for that one.
  [ "$(git -C "$dir" rev-parse --show-toplevel)" = "$dir" ] || { echo "not a worktree"; return; }
  is_ours "$dir" || { echo "not made by worktree-setup.sh"; return; }
  branch="$(git -C "$dir" branch --show-current)"
  valid_branch "$branch" && [ "$(worktree_dir "$branch")" = "$dir" ] ||
    { echo "not on the branch it was made for"; return; }
  [ ! -e "$(git -C "$dir" rev-parse --absolute-git-dir)/locked" ] || { echo "locked"; return; }
  changes="$(git -C "$dir" status --porcelain)" || { echo "git status failed"; return; }
  [ -z "$changes" ] || { echo "has uncommitted changes"; return; }

  tip="$(git -C "$dir" rev-parse HEAD)"
  git -C "$root" merge-base --is-ancestor "$tip" origin/main || { echo "not merged into origin/main"; return; }
  # A PR is merged with a merge commit, so its commits are never on main's own line of commits. A
  # branch whose tip is on that line has no work yet. (No `grep -q`: it would stop git halfway.)
  if git -C "$root" rev-list --first-parent origin/main | grep -x "$tip" >/dev/null; then
    echo "has no commits yet"
    return
  fi

  port="$(worktree_port "$dir")"
  [ -n "$port" ] || { echo "its env file has no PORT"; return; }
  if port_busy "$port"; then echo "something is running on its port $port"; fi
}

# No --force and no `branch -D`: git refuses what why_kept missed. `branch -d` compares with HEAD,
# and the main checkout may be behind, so it runs in the worktree, moved to origin/main.
remove() {
  local dir="$1" branch
  branch="$(git -C "$dir" branch --show-current)"
  db_sql "DROP DATABASE IF EXISTS $(worktree_db "$branch")" &&
    git -C "$dir" switch --quiet --detach origin/main &&
    git -C "$dir" branch --quiet -d "$branch" &&
    git -C "$root" worktree remove "$dir"
}

found=0
failed=0
for dir in "$root"/.claude/worktrees/*; do
  [ -d "$dir" ] || continue
  name="${dir#"$root"/}"
  why="$(why_kept "$dir")"
  if [ -n "$why" ]; then
    echo "keep     $name: $why"
  elif ! "$apply"; then
    found=$((found + 1))
    echo "remove   $name: merged"
  elif remove "$dir"; then
    echo "removed  $name"
  else
    failed=$((failed + 1))
    echo "FAILED   $name: see the message above. If its database is gone already, finish by hand with git worktree remove and git branch -d"
  fi
done

if [ "$found" -gt 0 ]; then
  echo "Nothing is removed yet. To remove $found worktree(s), each with its database and branch: scripts/worktree-prune.sh --yes"
fi
[ "$failed" -eq 0 ]
