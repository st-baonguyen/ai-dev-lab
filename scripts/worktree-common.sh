#!/usr/bin/env bash
# Sourced by worktree-setup.sh and worktree-prune.sh: what both must agree on, above all which
# folder and which database belong to a branch.

die() {
  echo "$(basename "$0"): $*" >&2
  exit 1
}

# Packages installed in the dev container are Linux ones: the git hooks, which run on the host at
# push time, would fail with them.
need_host() {
  [ ! -e "${WORKTREE_CONTAINER_MARK:-/.dockerenv}" ] ||
    die "run this on the host, not in the dev container: worktrees live on the host"
}

# The main checkout, also when the script is called from a worktree.
main_root() { git worktree list --porcelain 2>/dev/null | sed -n '1s/^worktree //p'; }

# <type>/<words-with-hyphens>, in lower case. Two different branches can then never share a folder
# or a database. Postgres cuts names at 63 characters: 9 for the prefix, 54 for the branch.
valid_branch() {
  local LC_ALL=C
  [[ "$1" =~ ^[a-z]+/[a-z0-9]+(-[a-z0-9]+)*$ ]] && [ "${#1}" -le 54 ]
}

worktree_dir() { echo "$root/.claude/worktrees/$(tr '/' '-' <<<"$1")"; }
worktree_db() { echo "ailab_wt_$(tr '/-' '__' <<<"$1")"; }

# The env file that worktree-setup.sh writes is also how a worktree of ours is recognized.
ENV_MARK='# Written by scripts/worktree-setup.sh'
is_ours() { [ -f "$1/.env" ] && [ "$(head -1 "$1/.env")" = "$ENV_MARK" ]; }
worktree_port() { sed -n 's/^PORT=//p' "$1/.env" | head -1; }

port_busy() { (exec 3<>"/dev/tcp/localhost/$1") 2>/dev/null; }

# The host port of the local compose database. No env file is read, so this can never be a hosted one.
need_db() {
  command -v docker >/dev/null || die "docker is not installed"
  db_port="$(cd "$root" && docker compose port db 5432 2>/dev/null </dev/null | sed -n '1s/.*://p')" || true
  [[ "$db_port" =~ ^[1-9][0-9]*$ ]] ||
    die "the local database is not running. Start it in $root: docker compose up -d db"
}

# db_sql <sql> [database]
db_sql() {
  (cd "$root" && docker compose exec -T db \
    psql -U postgres -d "${2:-postgres}" -v ON_ERROR_STOP=1 -qtAc "$1" </dev/null)
}
