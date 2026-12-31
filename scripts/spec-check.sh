#!/usr/bin/env bash
# Checks a spec in docs/specs/ and the tests that cite its criteria.
#   scripts/spec-check.sh lint  <spec>   the spec has every part, and each criterion can be tested
#   scripts/spec-check.sh trace <spec>   every criterion (AC) is cited by a test, and no test cites
#                                        a criterion the spec does not have
#   scripts/spec-check.sh red   <spec>   before the implementation: the AC tests fail for the right
#                                        reason and the tests of unchanged behavior (UB) pass
#   red --results <file> reads a Vitest JSON report instead of running the tests.
# A test cites a criterion by starting its title with the ID: it('FEAT-02-AC1 rejects ...').
# An ID in a comment, or on a line with .skip( or .todo(, does not count: it checks nothing.
# Exit 0 = fine, 1 = findings (printed), 2 = the check could not run.
set -uo pipefail

usage() {
  sed -n '2,11p' "$0" | sed 's/^# \{0,1\}//' >&2
  exit 2
}
stop() {
  echo "spec-check: $1" >&2
  exit 2
}

mode="${1:-}"
spec="${2:-}"
case "$mode" in lint | trace | red) ;; *) usage ;; esac
[ -f "$spec" ] || stop "no such spec: ${spec:-<none>}"
feat="$(basename "$spec" | grep -oE '^FEAT-[0-9]+')" || stop "the file must be named FEAT-NN-<slug>.md: $spec"
root="${SPEC_CHECK_ROOT:-$(git -C "$(dirname "$spec")" rev-parse --show-toplevel 2>/dev/null || pwd)}"

findings=0
finding() {
  findings=$((findings + 1))
  echo "  $1"
}

# The lines of one "## <name>" section, without HTML comments.
section() {
  awk -v want="## $1" '
    /^## / { on = ($0 == want); next }
    !on { next }
    skip { if ($0 ~ /-->/) skip = 0; next }
    /<!--/ { if ($0 !~ /-->/) skip = 1; next }
    { print }
  ' "$spec"
}

# The list items of a section, each on one line.
items() {
  section "$1" | awk '
    function flush() { if (item != "") print item; item = "" }
    /^- / { flush(); item = $0; next }
    /^[ \t]+[^ \t]/ && item != "" { sub(/^[ \t]+/, ""); item = item " " $0; next }
    { flush() }
    END { flush() }
  '
}

# A criterion that was dropped after the approval keeps its line and its number:
#   - **FEAT-02-AC2** — Removed: <why>
REMOVED='^- \*\*[A-Z0-9-]+\*\*[^[:alnum:]]*Removed([^[:alnum:]]|$)'

# The IDs of the spec that still count: spec_ids AC, spec_ids UB.
spec_ids() {
  local name=Requirements
  [ "$1" = UB ] && name='Unchanged behavior'
  items "$name" | grep -vE "$REMOVED" | grep -oE "^- \*\*${feat}-$1[0-9]+\*\*" | grep -oE "${feat}-$1[0-9]+"
}

# Every test file, as a path from the repo root.
test_files() {
  (cd "$root" && find tests e2e -type f \( -name '*.test.ts' -o -name '*.test.tsx' -o -name '*.spec.ts' \) 2>/dev/null | sort)
}

# The criteria of this feature that one test file cites: IDs inside a string, on a line that
# does not skip the test.
ids_in() {
  grep -vE '\.(skip|todo)\(' "$1" 2>/dev/null | grep -oE "['\"\`][^'\"\`]*['\"\`]" |
    grep -oE "${feat}-(AC|UB)[0-9]+" | sort -u
}

# "<id> <file>" for every criterion of this feature that a test file cites. Read once, on first use.
citations=''
cited() {
  local file
  if [ -z "$citations" ]; then
    citations="$(test_files | while IFS= read -r file; do
      ids_in "$root/$file" | sed "s|\$| $file|"
    done)"
    citations="${citations:-none}"
  fi
  [ "$citations" = none ] || echo "$citations"
}

# --- lint ---------------------------------------------------------------------------------------

# Words that say nothing a test can measure. A criterion names the number, code or text instead.
VAGUE='fast|quick|quickly|slow|friendly|user-friendly|easy|easily|simple|simply|intuitive|seamless|smooth|robust|flexible|efficient|appropriate|appropriately|reasonable|properly|correctly|as needed|if possible|and so on|etc|TBD|TODO'
VAGUE="$VAGUE|nhanh|chậm|thân thiện|dễ dùng|dễ dàng|đơn giản|hợp lý|linh hoạt|phù hợp|mượt|vân vân"

# check_items <section> <AC|UB>: item n starts with the ID number n, and is written with "shall".
check_items() {
  local name="$1" kind="$2" n=0 item id
  while IFS= read -r item; do
    [ -z "$item" ] && continue
    if [ "$kind" = UB ] && [ "$n" -eq 0 ] && grep -qE '^- None([^[:alnum:]]|$)' <<<"$item"; then return; fi
    n=$((n + 1))
    id="${feat}-${kind}${n}"
    case "$item" in
      "- **${id}**"*) ;;
      *)
        finding "\"## $name\", item $n must start with **${id}** (numbered from 1, no gaps, no repeats): ${item:0:70}"
        continue
        ;;
    esac
    grep -qE "$REMOVED" <<<"$item" && continue
    grep -qiE '(^|[^[:alnum:]])shall([^[:alnum:]]|$)' <<<"$item" ||
      finding "$id is not in EARS form: it needs \"the <system> shall <result>\""
    while IFS= read -r word; do
      [ -n "$word" ] && finding "$id uses \"$word\": write what a test can measure instead"
    done < <(LC_ALL=C grep -oiE "(^|[^[:alnum:]-])(${VAGUE})([^[:alnum:]-]|\$)" <<<"$item" |
      LC_ALL=C sed -E 's/^[[:space:][:punct:]]//; s/[[:space:][:punct:]]$//' | sort -u)
    case "$item" in *'???'*) finding "$id still has \"???\": decide it before the spec is approved" ;; esac
  done < <(items "$name")
}

lint() {
  local tier status name count max
  tier="$(sed -nE 's/^- \*\*Tier:\*\* *(quick|full) *$/\1/p' "$spec" | head -1)"
  [ -n "$tier" ] || finding 'the "- **Tier:**" line must say quick or full'
  status="$(sed -nE 's/^- \*\*Status:\*\* *(draft|approved) *$/\1/p' "$spec" | head -1)"
  [ -n "$status" ] || finding 'the "- **Status:**" line must say draft or approved'

  for name in Requirements 'Unchanged behavior' 'Out of scope'; do
    [ -n "$(items "$name")" ] ||
      finding "\"## $name\" is missing or has no list item (with nothing to list, write \"- None: <why>\")"
  done
  if grep -qE '^- None([^[:alnum:]]|$)' <<<"$(items Requirements)"; then finding 'a spec has at least one criterion'; fi

  check_items Requirements AC
  check_items 'Unchanged behavior' UB

  count="$(spec_ids AC | wc -l | tr -d ' ')"
  max=7
  [ "$tier" = quick ] && max=3
  [ "$count" -le "$max" ] ||
    finding "$count criteria: a ${tier:-full} spec has at most $max. Split it into specs that each fit one reviewable PR"

  if [ "$status" = approved ] && [ -n "$(items 'Open questions')" ]; then
    finding 'an approved spec has no open questions: answer them or set the status back to draft'
  fi
}

# --- trace --------------------------------------------------------------------------------------

trace() {
  local id files known
  known="$(
    spec_ids AC
    spec_ids UB
  )"
  [ -n "$(spec_ids AC)" ] || stop "$spec has no criterion: run 'lint' first"
  while IFS= read -r id; do
    [ -z "$id" ] && continue
    files="$(cited | awk -v id="$id" '$1 == id { print $2 }' | paste -sd ' ' -)"
    if [ -n "$files" ]; then
      echo "  $id  $files"
    else
      case "$id" in
        *-AC*) finding "$id  no test cites it" ;;
        *) echo "  $id  (no test: say in the plan which existing test covers it)" ;;
      esac
    fi
  done <<<"$known"
  while IFS= read -r id; do
    [ -z "$id" ] && continue
    grep -qxF "$id" <<<"$known" ||
      finding "$id is cited by $(cited | awk -v id="$id" '$1 == id { print $2 }' | paste -sd ' ' -) but is not in the spec"
  done < <(cited | awk '{ print $1 }' | sort -u)
}

# --- red ----------------------------------------------------------------------------------------

# A test that cannot even load its subject is red for the right reason only when the subject is a
# module of the app that does not exist yet.
MISSING_MODULE="(Cannot find (package|module)|Failed to resolve import) ['\"]@/"
# A failure that says the test itself is broken.
BROKEN_TEST='^(SyntaxError|ReferenceError)|timed out'

red() {
  local results="${1:-}" unit=() e2e=() file id status name msg reds='' flagged=''
  command -v jq >/dev/null 2>&1 || stop 'jq is not installed (brew install jq)'

  while IFS= read -r file; do
    case "$file" in
      '') ;;
      e2e/*) e2e+=("$file") ;;
      *) unit+=("$file") ;;
    esac
  done < <(cited | awk '{ print $2 }' | sort -u)
  for file in ${e2e[@]+"${e2e[@]}"}; do
    echo "  not run: $file (this check runs unit tests only)"
  done
  if [ "${#unit[@]}" -eq 0 ]; then
    finding "no unit test cites a criterion of $feat"
    return
  fi

  if [ -n "$results" ]; then
    report="$results"
    [ -s "$report" ] || stop "no such report: $report"
  else
    report="$(mktemp)"
    trap 'rm -f "$report"' EXIT
    (cd "$root" && pnpm exec vitest run "${unit[@]}" --reporter=json --outputFile="$report") >/dev/null 2>&1
    [ -s "$report" ] || stop 'Vitest wrote no report: run the tests by hand to see why'
  fi

  while IFS=$'\t' read -r id status file name msg; do
    if [ "$id" = FILE ]; then
      if grep -qE "$MISSING_MODULE" <<<"$msg"; then
        while IFS= read -r id; do
          case "$id" in
            *-AC*)
              reds="$reds$id"$'\n'
              echo "  red    $id  $file does not load: $msg"
              ;;
            *-UB*)
              flagged="$flagged$id"$'\n'
              finding "$id cannot run: $file does not load ($msg). Keep the tests of unchanged behavior in a file that loads today"
              ;;
          esac
        done < <(ids_in "$root/$file")
      else
        finding "$file does not load, which is a broken test file and not a failing test: $msg"
      fi
      continue
    fi
    flagged="$flagged$id"$'\n'
    case "$id:$status" in
      *-AC*:failed)
        if grep -qE "$BROKEN_TEST" <<<"$msg"; then
          finding "$id fails for the wrong reason: \"$name\" in $file: $msg"
        else
          reds="$reds$id"$'\n'
          echo "  red    $id  \"$name\": $msg"
        fi
        ;;
      *-AC*:passed) finding "$id passes before the implementation: \"$name\" in $file tests nothing new" ;;
      *-UB*:passed) echo "  green  $id  \"$name\"" ;;
      *-UB*:failed) finding "$id must pass before the implementation: \"$name\" in $file: $msg" ;;
      *) finding "$id is $status, so it checks nothing: \"$name\" in $file" ;;
    esac
  done < <(jq -r --arg root "$root/" --arg feat "$feat" '
    def first_line: (. // "") | split("\n")[0] | if . == "" then "-" else . end;
    .testResults[] as $f
    | ($f.name | ltrimstr($root)) as $file
    | (
        $f.assertionResults[] as $t
        | ($t.fullName | [scan($feat + "-(?:AC|UB)[0-9]+")] | unique)[] as $id
        | [$id, $t.status, $file, $t.fullName, ($t.failureMessages[0] | first_line)]
      ),
      (
        select(($f.assertionResults | length) == 0 and $f.status == "failed")
        | ["FILE", "failed", $file, "-", ($f.message | first_line)]
      )
    | @tsv' "$report")

  while IFS= read -r id; do
    [ -z "$id" ] && continue
    if grep -qxF "$id" <<<"$reds" || grep -qxF "$id" <<<"$flagged"; then continue; fi
    if cited | grep -q "^$id e2e/"; then
      finding "$id has no failing unit test, and its e2e test was not run"
    elif cited | grep -q "^$id "; then
      finding "$id has no failing test: put the ID in the title of the test that checks it"
    else
      finding "$id  no test cites it"
    fi
  done < <(spec_ids AC)
}

# Fill the cache here: inside a pipe, cited runs in a subshell that cannot keep it.
[ "$mode" = lint ] || cited >/dev/null

case "$mode" in
  lint) lint ;;
  trace) trace ;;
  red)
    case "${3:-}" in
      '') red ;;
      --results)
        [ -n "${4:-}" ] || usage
        red "$4"
        ;;
      *) usage ;;
    esac
    ;;
esac

if [ "$findings" -gt 0 ]; then
  echo "spec-check $mode: $findings finding(s) in $spec"
  exit 1
fi
echo "spec-check $mode: ok ($spec)"
