#!/usr/bin/env bash
# One task, one worktree: its own folder, branch, port and database, so that two tasks never touch
# each other's state. Needs git 2.48 or later and the local compose database.
# Usage: scripts/worktree-setup.sh <branch>     e.g. feat/quiz-question-import
# The branch starts at the latest origin/main, unless it exists already. Run it again to finish a
# setup that failed. That also installs packages, applies pending migrations and runs the seed.
# One setup at a time: two that start at the same moment can pick the same port.
set -euo pipefail
. "$(dirname "$0")/worktree-common.sh"

[ $# -eq 1 ] || die "usage: scripts/worktree-setup.sh <branch>"
branch="$1"
valid_branch "$branch" ||
  die "'$branch' is not a branch name like feat/quiz-question-import (lower case, one slash, at most 54 characters)"
need_host
# A variable of the shell wins over an env file, so the app would use this database instead.
[ -z "${DATABASE_URL:-}" ] || die "DATABASE_URL is set in this shell. Run 'unset DATABASE_URL' first"
command -v pnpm >/dev/null || die "pnpm is not installed"
root="$(main_root)" || die "not in a git repository"
need_db

dir="$(worktree_dir "$branch")"
db="$(worktree_db "$branch")"

if [ -e "$dir" ]; then
  is_ours "$dir" || die "$dir exists and was not made by this script"
  [ "$(git -C "$dir" branch --show-current)" = "$branch" ] || die "$dir is not on branch $branch"
  port="$(worktree_port "$dir")"
else
  git -C "$root" fetch --quiet origin || die "could not fetch from origin"
  # Not 3001 or 3002: the dev container publishes both, and does not start while one is taken.
  port=3003
  taken=' '
  for other in "$root"/.claude/worktrees/*; do
    if is_ours "$other"; then taken="$taken$(worktree_port "$other") "; fi
  done
  while port_busy "$port" || [[ "$taken" = *" $port "* ]]; do
    port=$((port + 1))
    [ "$port" -le 3099 ] || die "no free port between 3003 and 3099"
  done

  # --relative-paths: git in the dev container sees the repo at another path and can still read it.
  # --no-track: a plain `git push` must not aim at main.
  add=(git -C "$root" worktree add --relative-paths)
  if git -C "$root" show-ref --verify --quiet "refs/heads/$branch"; then
    "${add[@]}" "$dir" "$branch"
  elif git -C "$root" show-ref --verify --quiet "refs/remotes/origin/$branch"; then
    "${add[@]}" --track -b "$branch" "$dir" "origin/$branch"
  else
    "${add[@]}" --no-track -b "$branch" "$dir" origin/main
  fi

  cat >"$dir/.env" <<EOF
$ENV_MARK
# No secrets: the env file of the main checkout is never copied. PORT is read by the worktree
# scripts only; Next.js needs it on the command line (pnpm dev -p $port).
PORT=$port
DATABASE_URL="postgresql://postgres:postgres@localhost:$db_port/$db"
EOF
fi

cd "$dir"
pnpm install --frozen-lockfile
pnpm prisma generate

[ "$(db_sql "SELECT 1 FROM pg_database WHERE datname = '$db'")" = 1 ] || db_sql "CREATE DATABASE $db"
url="postgresql://postgres:postgres@localhost:$db_port/$db"
DATABASE_URL="$url" pnpm prisma migrate deploy
DATABASE_URL="$url" pnpm prisma db seed
# The seed makes Alice and Bob plain users. Here, and only here, Bob can open the admin pages.
db_sql "UPDATE \"User\" SET role = 'SUPER_ADMIN' WHERE id = '00000000-0000-7000-8000-000000000002'" "$db"

cat <<EOF

Ready: $dir
  branch    $branch
  database  $db
  app       http://localhost:$port

Run the app there, as a super admin (Bob), as a user (Alice) or as a guest. As a guest, open it in
a private window: a sign-in cookie of localhost:3000 is sent here too, and fails without Google keys.
  cd $dir
  DEV_ACTOR_ID=00000000-0000-7000-8000-000000000002 pnpm dev -p $port
  DEV_ACTOR_ID=00000000-0000-7000-8000-000000000001 pnpm dev -p $port
  pnpm dev -p $port
EOF
