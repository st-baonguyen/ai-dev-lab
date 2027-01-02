#!/usr/bin/env bash
# Tests for scripts/worktree-setup.sh and worktree-prune.sh. Run: bash scripts/test-worktree.sh
# Git is real, in a throwaway clone; docker and pnpm are fakes that write down how they were called.
set -uo pipefail

dir="$(cd "$(dirname "$0")" && pwd)"
tmp="$(cd "$(mktemp -d)" && pwd -P)"
listeners=()
cleanup() {
  for pid in ${listeners[@]+"${listeners[@]}"}; do kill "$pid" 2>/dev/null && wait "$pid" 2>/dev/null; done
  rm -r "$tmp" </dev/null # git's files are read-only: on a terminal, rm would ask about each one
}
trap cleanup EXIT
pass=0
fail=0

ok() { pass=$((pass + 1)); printf '  ok    %s\n' "$1"; }
bad() { fail=$((fail + 1)); printf '  FAIL  %s\n        got: %s\n' "$1" "$2"; }
contains() { case "$2" in *"$3"*) ok "$1" ;; *) bad "$1" "$2" ;; esac; }
lacks() { case "$2" in *"$3"*) bad "$1" "$2" ;; *) ok "$1" ;; esac; }
is() { if [ "$2" = "$3" ]; then ok "$1"; else bad "$1" "$2"; fi; }
exists() { if [ -e "$2" ]; then ok "$1"; else bad "$1" "$2 is missing"; fi; }
gone() { if [ -e "$2" ]; then bad "$1" "$2 is still there"; else ok "$1"; fi; }

# The user's own git settings (signing, hooks) must not matter, and neither may a DATABASE_URL.
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1
export GIT_AUTHOR_NAME=t GIT_AUTHOR_EMAIL=t@example.com GIT_COMMITTER_NAME=t GIT_COMMITTER_EMAIL=t@example.com
export WORKTREE_CONTAINER_MARK="$tmp/in-container"
unset DATABASE_URL

mkdir "$tmp/bin"
export FAKE="$tmp"
: >"$tmp/log"
echo ailab >"$tmp/dbs"
cat >"$tmp/bin/docker" <<'EOF'
#!/usr/bin/env bash
echo "docker $*" >>"$FAKE/log"
[ ! -e "$FAKE/db-down" ] || exit 1
for sql in "$@"; do :; done
name="$(grep -oE 'ailab_wt_[a-z0-9_]+' <<<"$sql" | head -1)"
case "$*" in
  'compose port db 5432') echo 0.0.0.0:5433 ;;
  *'FROM pg_database'*) if grep -qx "$name" "$FAKE/dbs"; then echo 1; fi ;;
  *'CREATE DATABASE'*) echo "$name" >>"$FAKE/dbs" ;;
  *'DROP DATABASE'*)
    [ ! -e "$FAKE/drop-fails" ] || exit 1
    grep -vx "$name" "$FAKE/dbs" >"$FAKE/dbs.new"
    mv "$FAKE/dbs.new" "$FAKE/dbs"
    ;;
esac
EOF
cat >"$tmp/bin/pnpm" <<'EOF'
#!/usr/bin/env bash
echo "pnpm $* | in $(basename "$PWD") | ${DATABASE_URL:-no url}" >>"$FAKE/log"
[ ! -e "$FAKE/pnpm-fails" ] || exit 1
EOF
chmod +x "$tmp/bin/docker" "$tmp/bin/pnpm"
export PATH="$tmp/bin:$PATH"

git init -q --bare -b main "$tmp/origin.git"
git clone -q "$tmp/origin.git" "$tmp/repo" 2>/dev/null
cd "$tmp/repo" || exit 1
git switch -q -c main 2>/dev/null
printf '.env*\nnode_modules\n.claude/worktrees\n' >.gitignore
echo 'GOOGLE_CLIENT_SECRET=main-secret' >.env
git add .gitignore && git commit -qm init && git push -q origin main

wt="$tmp/repo/.claude/worktrees"
setup() { "$dir/worktree-setup.sh" "$@" 2>&1; }
prune() { "$dir/worktree-prune.sh" "$@" 2>&1; }
port() { sed -n 's/^PORT=//p' "$wt/$1/.env"; }
has_branch() { git show-ref --verify --quiet "refs/heads/$1" && echo yes || echo no; }
has_db() { grep -qx "$1" "$tmp/dbs" && echo yes || echo no; }
work() { (cd "$wt/$1" && echo "$1" >"$1.txt" && git add . && git commit -qm "work on $1"); }
# merge <branch>: what the merge button on GitHub does; the main checkout does not see it
merge() {
  git clone -q "$tmp/origin.git" "$tmp/github" &&
    (cd "$tmp/github" && git fetch -q "$tmp/repo" "$1" && git merge -q --no-ff -m "Merge $1" FETCH_HEAD && git push -q origin main)
  rm -r "$tmp/github" </dev/null
}
listen() {
  node -e "require('net').createServer().listen($1)" &
  listeners+=($!)
  for _ in 1 2 3 4 5 6 7 8 9 10; do
    (exec 3<>"/dev/tcp/localhost/$1") 2>/dev/null && return
    sleep 0.3
  done
}

echo "worktree-setup.sh refuses"
for name in main feat/ 'feat/a b' Feat/x feat/a/b feat/a_b feat/-a '../x/y' "feat/$(printf 'a%.0s' {1..50})"; do
  contains "branch name '$name'" "$(setup "$name")" 'is not a branch name like'
done
contains "no branch" "$(setup)" 'usage:'
touch "$tmp/in-container"
contains "in the dev container" "$(setup feat/one)" 'not in the dev container'
contains "prune in the dev container" "$(prune)" 'not in the dev container'
rm "$tmp/in-container"
touch "$tmp/db-down"
contains "while the local database is down" "$(setup feat/one)" 'the local database is not running'
rm "$tmp/db-down"
contains "with a DATABASE_URL in the shell" "$(DATABASE_URL=postgresql://hosted/db setup feat/one)" 'DATABASE_URL is set'
mkdir -p "$wt/feat-one"
contains "a folder it did not make" "$(setup feat/one)" 'was not made by this script'
rmdir "$wt/feat-one"
gone "nothing was created by any of these" "$wt/feat-one"
is "no branch either" "$(has_branch feat/one)" no

echo "worktree-setup.sh creates"
: >"$tmp/log"
out="$(setup feat/one)"
log="$(cat "$tmp/log")"
one="$(port feat-one)"
contains "it says where the app will be" "$out" "http://localhost:$one"
if [ "$one" -ge 3003 ]; then ok "ports 3001 and 3002 are left to the dev container"; else bad "port of the dev container" "$one"; fi
is "its own branch" "$(git -C "$wt/feat-one" branch --show-current)" feat/one
is "its own database" "$(has_db ailab_wt_feat_one)" yes
contains "the env file points to that database" "$(cat "$wt/feat-one/.env")" '@localhost:5433/ailab_wt_feat_one"'
lacks "no secret is copied" "$(cat "$wt/feat-one/.env")" main-secret
contains "packages come from the lockfile" "$log" 'pnpm install --frozen-lockfile | in feat-one'
contains "migrations run on that database" "$log" 'pnpm prisma migrate deploy | in feat-one | postgresql://postgres:postgres@localhost:5433/ailab_wt_feat_one'
contains "the seed runs on that database" "$log" 'pnpm prisma db seed | in feat-one | postgresql://postgres:postgres@localhost:5433/ailab_wt_feat_one'
contains "Bob becomes an admin in that database" "$log" "psql -U postgres -d ailab_wt_feat_one -v ON_ERROR_STOP=1 -qtAc UPDATE \"User\" SET role = 'SUPER_ADMIN'"
is "the worktree is clean" "$(git -C "$wt/feat-one" status --porcelain)" ''
is "the branch does not track main" "$(git -C "$wt/feat-one" rev-parse --abbrev-ref '@{u}' 2>/dev/null)" ''
contains "the link to the repo is relative" "$(cat "$wt/feat-one/.git")" 'gitdir: ../'

(cd "$tmp" && git clone -q origin.git other && cd other && echo new >new.txt && git add . && git commit -qm newer && git push -q origin main)
listen $((one + 1))
setup feat/two >/dev/null
two="$(port feat-two)"
exists "a branch starts at the latest origin/main" "$wt/feat-two/new.txt"
if [ "$two" -gt $((one + 1)) ]; then ok "a taken port and the port of another worktree are skipped"; else bad "ports" "$one $two"; fi

echo "worktree-setup.sh again"
echo 'EXTRA=1' >>"$wt/feat-one/.env"
touch "$tmp/pnpm-fails"
setup feat/three >/dev/null && bad "a failed install stops it" "exit 0" || ok "a failed install stops it"
is "before the database is made" "$(has_db ailab_wt_feat_three)" no
rm "$tmp/pnpm-fails"
setup feat/three >/dev/null
is "the next run finishes the job" "$(has_db ailab_wt_feat_three)" yes
contains "a finished worktree keeps its port" "$(setup feat/one)" "http://localhost:$one"
contains "and its env file" "$(cat "$wt/feat-one/.env")" 'EXTRA=1'
git branch -q feat/old main && setup feat/old >/dev/null
is "a branch that exists is used as it is" "$(git -C "$wt/feat-old" rev-parse HEAD)" "$(git rev-parse main)"
(cd "$tmp/other" && git switch -q -c feat/pushed && git commit -q --allow-empty -m pushed && git push -q origin feat/pushed)
setup feat/pushed >/dev/null
is "a branch that is only on GitHub is continued" "$(git -C "$wt/feat-pushed" log -1 --format=%s)" pushed
is "and tracks it" "$(git -C "$wt/feat-pushed" rev-parse --abbrev-ref '@{u}')" origin/feat/pushed
contains "it works from inside a worktree too" "$(cd "$wt/feat-one" && setup feat/one)" "Ready: $wt/feat-one"

echo "worktree-prune.sh keeps"
# one: merged. two: no commits. three: not merged. old: merged, then a file was changed.
for name in feat-one feat-three feat-old; do work "$name"; done
merge feat/one
merge feat/old
echo change >>"$wt/feat-old/feat-old.txt"
mkdir "$wt/plain-folder"
git worktree add -q -b feat/manual "$wt/feat-manual" 2>/dev/null
cp "$tmp/dbs" "$tmp/dbs.before"
out="$(prune)"
contains "a branch without commits" "$out" 'keep     .claude/worktrees/feat-two: has no commits yet'
contains "a branch that is not merged" "$out" 'keep     .claude/worktrees/feat-three: not merged into origin/main'
contains "uncommitted changes" "$out" 'keep     .claude/worktrees/feat-old: has uncommitted changes'
contains "a worktree it did not make" "$out" 'keep     .claude/worktrees/feat-manual: not made by worktree-setup.sh'
contains "a folder that is no worktree" "$out" 'keep     .claude/worktrees/plain-folder: not a worktree'
contains "a merged one is listed for removal" "$out" 'remove   .claude/worktrees/feat-one: merged'
exists "nothing is removed without --yes" "$wt/feat-one"
is "no database either" "$(cat "$tmp/dbs")" "$(cat "$tmp/dbs.before")"
contains "an unknown option is refused" "$(prune --force)" 'usage:'

git worktree lock "$wt/feat-one"
contains "a locked worktree" "$(prune --yes)" 'keep     .claude/worktrees/feat-one: locked'
git worktree unlock "$wt/feat-one"
git -C "$wt/feat-one" switch -q -c feat/elsewhere
contains "a worktree on another branch" "$(prune --yes)" 'keep     .claude/worktrees/feat-one: not on the branch it was made for'
git -C "$wt/feat-one" switch -q feat/one
listen "$one"
contains "a worktree whose app is running" "$(prune --yes)" "keep     .claude/worktrees/feat-one: something is running on its port $one"
kill "${listeners[1]}" && wait "${listeners[1]}" 2>/dev/null
exists "all of them are still there" "$wt/feat-one"

echo "worktree-prune.sh --yes"
touch "$tmp/drop-fails"
out="$(prune --yes)"
code=$?
contains "a database that cannot be dropped is reported" "$out" 'FAILED   .claude/worktrees/feat-one'
is "with exit 1" "$code" 1
exists "and its worktree stays" "$wt/feat-one"
rm "$tmp/drop-fails"
contains "a merged worktree is removed" "$(prune --yes)" 'removed  .claude/worktrees/feat-one'
gone "its folder" "$wt/feat-one"
is "its branch" "$(has_branch feat/one)" no
is "its database" "$(has_db ailab_wt_feat_one)" no
for name in two three old; do
  exists "feat-$name stays" "$wt/feat-$name"
  is "with its branch" "$(has_branch "feat/$name")" yes
  is "and its database" "$(has_db "ailab_wt_feat_$name")" yes
done
is "the main database was never touched" "$(has_db ailab)" yes
exists "the env file of the main checkout stays" "$tmp/repo/.env"

echo
echo "$pass passed, $fail failed"
[ "$fail" -eq 0 ]
