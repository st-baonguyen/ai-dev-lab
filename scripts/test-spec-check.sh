#!/usr/bin/env bash
# Tests for scripts/spec-check.sh. Run: bash scripts/test-spec-check.sh
# Uses a throwaway folder as the repo root; `red` reads prepared Vitest reports, so no test runs.
set -uo pipefail

dir="$(cd "$(dirname "$0")" && pwd)"
tmp="$(cd "$(mktemp -d)" && pwd -P)"
trap 'rm -r "$tmp"' EXIT
pass=0
fail=0

ok() { pass=$((pass + 1)); printf '  ok    %s\n' "$1"; }
bad() { fail=$((fail + 1)); printf '  FAIL  %s\n        got: %s\n' "$1" "$2"; }
contains() { case "$2" in *"$3"*) ok "$1" ;; *) bad "$1" "$2" ;; esac; }
lacks() { case "$2" in *"$3"*) bad "$1" "$2" ;; *) ok "$1" ;; esac; }
is() { if [ "$2" = "$3" ]; then ok "$1"; else bad "$1" "$2"; fi; }

export SPEC_CHECK_ROOT="$tmp"
mkdir -p "$tmp/docs/specs" "$tmp/tests/core" "$tmp/e2e"
spec="$tmp/docs/specs/FEAT-02-topic-search.md"
check() { "$dir/spec-check.sh" "$@" 2>&1; }
code() { "$dir/spec-check.sh" "$@" >/dev/null 2>&1; echo $?; }

good_spec() {
  cat >"$spec" <<'EOF'
# FEAT-02 · Topic search

- **Tier:** full
- **Status:** approved
- **Issue:** none

## Context

Admins cannot find a topic once the list has more than one page.

## Requirements

<!-- a note that mentions fast and FEAT-02-AC9, which the check must not read -->

- **FEAT-02-AC1** — When an admin submits a search text, the topic list shall show only the topics
  whose name contains that text, ignoring case.
- **FEAT-02-AC2** — If the search text is longer than 100 characters, then the list endpoint shall
  answer 400 with the code `VALIDATION_ERROR`.

## Unchanged behavior

- **FEAT-02-UB1** — The topic list shall still show 20 topics per page without a search text.

## Out of scope

- Searching in descriptions.
EOF
}
# edit <sed program>: change the good spec
edit() { good_spec && sed -i.bak -E "$1" "$spec" && rm "$spec.bak"; }

echo "spec-check.sh lint"
good_spec
contains "a complete spec passes" "$(check lint "$spec")" "lint: ok"
is "exit 0 when it passes" "$(code lint "$spec")" 0

edit '/^## Out of scope/,$d'
contains "missing section is reported" "$(check lint "$spec")" '"## Out of scope" is missing'
is "exit 1 on a finding" "$(code lint "$spec")" 1

edit 's/FEAT-02-AC2/FEAT-02-AC1/'
contains "repeated ID is reported" "$(check lint "$spec")" 'item 2 must start with **FEAT-02-AC2**'

edit 's/FEAT-02-AC2/FEAT-02-AC3/'
contains "gap in the numbers is reported" "$(check lint "$spec")" 'item 2 must start with **FEAT-02-AC2**'

edit 's/FEAT-02-AC2/FEAT-03-AC2/'
contains "ID of another feature is reported" "$(check lint "$spec")" 'item 2 must start with **FEAT-02-AC2**'

edit 's/shall show only/shows only/'
contains "criterion without shall is reported" "$(check lint "$spec")" 'FEAT-02-AC1 is not in EARS form'

edit 's/answer 400/answer fast and properly, with 400/'
out="$(check lint "$spec")"
contains "vague word is reported" "$out" 'FEAT-02-AC2 uses "fast"'
contains "second vague word is reported" "$out" 'FEAT-02-AC2 uses "properly"'

edit 's/20 topics per page/các topic một cách hợp lý/'
contains "Vietnamese vague word is reported" "$(check lint "$spec")" 'FEAT-02-UB1 uses "hợp lý"'

edit 's/without a search text/on breakfast days/'
lacks "a word inside another word is not reported" "$(check lint "$spec")" 'uses "fast"'

good_spec
lacks "text in an HTML comment is not read" "$(check lint "$spec")" 'fast'

edit 's/answer 400/answer ???/'
contains "??? is reported" "$(check lint "$spec")" 'FEAT-02-AC2 still has "???"'

good_spec
for n in 3 4 5 6 7 8; do
  sed -i.bak -E "/^## Unchanged behavior/i\\
- **FEAT-02-AC$n** — The list shall show result number $n.\\
" "$spec" && rm "$spec.bak"
done
contains "8 criteria are too many for a full spec" "$(check lint "$spec")" '8 criteria: a full spec has at most 7'

edit 's/Tier:\*\* full/Tier:** quick/'
contains "2 criteria fit a quick spec" "$(check lint "$spec")" "lint: ok"
sed -i.bak -E "/^## Unchanged behavior/i\\
- **FEAT-02-AC3** — The list shall show result 3.\\
- **FEAT-02-AC4** — The list shall show result 4.\\
" "$spec" && rm "$spec.bak"
contains "4 criteria are too many for a quick spec" "$(check lint "$spec")" '4 criteria: a quick spec has at most 3'

edit 's/Tier:\*\* full/Tier:** big/'
contains "unknown tier is reported" "$(check lint "$spec")" 'must say quick or full'

edit 's/Status:\*\* approved/Status:** draft | approved/'
contains "status left as in the template is reported" "$(check lint "$spec")" 'must say draft or approved'

edit 's/^- \*\*FEAT-02-UB1.*/- None: the list is new./'
contains '"- None" is accepted for unchanged behavior' "$(check lint "$spec")" "lint: ok"

good_spec
printf '\n## Open questions\n\n- Who decides the page size?\n' >>"$spec"
contains "approved spec with an open question is reported" "$(check lint "$spec")" 'an approved spec has no open questions'

edit 's/(FEAT-02-AC1\*\* — ).*/\1Removed: search moved to FEAT-05./; /whose name contains/d'
contains "a removed criterion keeps its number and needs no wording" "$(check lint "$spec")" "lint: ok"
echo "it('FEAT-02-AC2 rejects a long text', () => {});" >"$tmp/tests/core/topic.test.ts"
contains "and needs no test" "$(check trace "$spec")" "trace: ok"
echo "it('FEAT-02-AC1 finds topics', () => {});" >>"$tmp/tests/core/topic.test.ts"
contains "and a test that still cites it is reported" "$(check trace "$spec")" 'FEAT-02-AC1 is cited by tests/core/topic.test.ts but is not in the spec'
rm "$tmp/tests/core/topic.test.ts"

cp "$spec" "$tmp/docs/specs/topic-search.md"
is "a file not named FEAT-NN-... cannot be checked" "$(code lint "$tmp/docs/specs/topic-search.md")" 2
is "a missing file cannot be checked" "$(code lint "$tmp/docs/specs/FEAT-09-none.md")" 2
is "an unknown command cannot be checked" "$(code check "$spec")" 2

echo "spec-check.sh trace"
good_spec
cat >"$tmp/tests/core/topic.test.ts" <<'EOF'
it('FEAT-02-AC1 finds topics by a part of the name', () => {});
it('FEAT-02-UB1 still shows 20 topics per page', () => {});
it('FEAT-020-AC7 belongs to another feature', () => {});
EOF
out="$(check trace "$spec")"
contains "criterion without a test is reported" "$out" 'FEAT-02-AC2  no test cites it'
contains "covered criterion names its file" "$out" 'FEAT-02-AC1  tests/core/topic.test.ts'
lacks "a longer feature number is another feature" "$out" 'FEAT-020'
is "exit 1 when a criterion has no test" "$(code trace "$spec")" 1

echo "it('FEAT-02-AC2 rejects a long text with VALIDATION_ERROR', () => {});" >"$tmp/e2e/topic.spec.ts"
contains "all criteria covered passes, e2e included" "$(check trace "$spec")" "trace: ok"

printf '%s\n' '// FEAT-02-AC2 is not testable yet' "it.skip('FEAT-02-AC2 rejects a long text', () => {});" \
  'it.todo("FEAT-02-AC2 rejects a long text");' >"$tmp/e2e/topic.spec.ts"
out="$(check trace "$spec")"
contains "an ID in a comment or in a skipped test does not count" "$out" 'FEAT-02-AC2  no test cites it'
printf 'it(\n  `FEAT-02-AC2 rejects a long text`,\n  () => {},\n);\n' >"$tmp/e2e/topic.spec.ts"
contains "an ID in a title on its own line counts" "$(check trace "$spec")" "trace: ok"

edit 's/^- \*\*FEAT-02-UB1.*/- None: the list is new./'
contains "cited ID that the spec lacks is reported" "$(check trace "$spec")" 'FEAT-02-UB1 is cited by tests/core/topic.test.ts but is not in the spec'

good_spec
echo "it('FEAT-02-AC1 finds topics', () => {});" >"$tmp/tests/core/topic.test.ts"
out="$(check trace "$spec")"
contains "unchanged behavior without a test is only noted" "$out" 'FEAT-02-UB1  (no test'
contains "and the trace still passes" "$out" "trace: ok"

echo "spec-check.sh red"
# report <file-level status> <file-level message> <tests as JSON array>: a Vitest report for topic.test.ts
report() {
  jq -n --arg name "$tmp/tests/core/topic.test.ts" --arg status "$1" --arg message "$2" --argjson tests "$3" \
    '{testResults: [{name: $name, status: $status, message: $message, assertionResults: $tests}]}' >"$tmp/report.json"
}
t() { jq -cn --arg n "$1" --arg s "$2" --arg m "${3:-}" '{fullName: $n, status: $s, failureMessages: (if $m == "" then [] else [$m] end)}'; }
tests() { jq -cs . <<<"$*"; }
red() { check red "$spec" --results "$tmp/report.json"; }

good_spec
rm "$tmp/e2e/topic.spec.ts"
cat >"$tmp/tests/core/topic.test.ts" <<'EOF'
it('FEAT-02-AC1 finds topics by a part of the name', () => {});
it('FEAT-02-AC2 rejects a long text', () => {});
it('FEAT-02-UB1 still shows 20 topics per page', () => {});
EOF
ac1_red="$(t 'search FEAT-02-AC1 finds topics by a part of the name' failed $'AssertionError: expected 3 to be 1\n    at x.ts:1:1')"
ac2_red="$(t 'search FEAT-02-AC2 rejects a long text' failed 'TypeError: listTopics is not a function')"
ub1_green="$(t 'list FEAT-02-UB1 still shows 20 topics per page' passed)"

report failed '' "$(tests "$ac1_red" "$ac2_red" "$ub1_green")"
out="$(red)"
contains "AC tests red and UB tests green passes" "$out" "red: ok"
contains "the reason of each red test is printed, first line only" "$out" 'red    FEAT-02-AC1  "search FEAT-02-AC1 finds topics by a part of the name": AssertionError: expected 3 to be 1'
lacks "the stack is not printed" "$out" 'at x.ts'
contains "green UB tests are listed" "$out" 'green  FEAT-02-UB1'

report failed '' "$(tests "$(t 'search FEAT-02-AC1 finds topics by a part of the name' passed)" "$ac2_red" "$ub1_green")"
out="$(red)"
contains "AC test that passes already is reported" "$out" 'FEAT-02-AC1 passes before the implementation'
is "exit 1 on a finding" "$(code red "$spec" --results "$tmp/report.json")" 1

report failed '' "$(tests "$ac1_red" "$ac2_red" "$(t 'list FEAT-02-UB1 still shows 20 topics per page' failed 'AssertionError: expected 10 to be 20')")"
contains "UB test that fails is reported" "$(red)" 'FEAT-02-UB1 must pass before the implementation'

report failed '' "$(tests "$ac1_red" "$(t 'search FEAT-02-AC2 rejects a long text' failed 'ReferenceError: listTopics is not defined')" "$ub1_green")"
contains "a test broken by a typo is the wrong reason" "$(red)" 'FEAT-02-AC2 fails for the wrong reason'

report failed '' "$(tests "$ac1_red" "$(t 'search FEAT-02-AC2 rejects a long text' failed 'Error: Test timed out in 5000ms.')" "$ub1_green")"
contains "a timeout is the wrong reason" "$(red)" 'FEAT-02-AC2 fails for the wrong reason'

report failed '' "$(tests "$ac1_red" "$(t 'search FEAT-02-AC2 rejects a long text' skipped)" "$ub1_green")"
contains "skipped test is reported" "$(red)" 'FEAT-02-AC2 is skipped'

report failed '' "$(tests "$ac1_red" "$ub1_green")"
contains "ID outside the test title is reported" "$(red)" 'FEAT-02-AC2 has no failing test: put the ID in the title'

report failed '' "$(tests "$(t 'search FEAT-02-AC1 and FEAT-02-AC2 in one test' failed 'AssertionError: expected 3 to be 1')" "$ub1_green")"
contains "one failing test can cover two criteria" "$(red)" "red: ok"

report failed "Cannot find package '@/core/services/search.service' imported from $tmp/tests/core/topic.test.ts" '[]'
out="$(red)"
contains "a missing app module is the right reason" "$out" 'red    FEAT-02-AC1  tests/core/topic.test.ts does not load'
contains "but a UB test in that file cannot count as green" "$out" 'FEAT-02-UB1 cannot run'

report failed $'Transform failed with 1 error:\n\n[PARSE_ERROR] Unexpected token' '[]'
out="$(red)"
contains "a file with a syntax error is a broken test file" "$out" 'tests/core/topic.test.ts does not load, which is a broken test file'
is "and it fails the check" "$(code red "$spec" --results "$tmp/report.json")" 1

report failed "Cannot find package 'left-pad' imported from $tmp/tests/core/topic.test.ts" '[]'
contains "a missing npm package is a broken test file" "$(red)" 'does not load, which is a broken test file'

cat >"$tmp/tests/core/topic.test.ts" <<'EOF'
it('FEAT-02-AC1 finds topics by a part of the name', () => {});
it('FEAT-02-UB1 still shows 20 topics per page', () => {});
EOF
echo "it('FEAT-02-AC2 rejects a long text', () => {});" >"$tmp/e2e/topic.spec.ts"
report failed '' "$(tests "$ac1_red" "$ub1_green")"
out="$(red)"
contains "e2e files are named as not run" "$out" 'not run: e2e/topic.spec.ts'
contains "a criterion with only an e2e test is reported" "$out" 'FEAT-02-AC2 has no failing unit test, and its e2e test was not run'

rm "$tmp/e2e/topic.spec.ts" "$tmp/tests/core/topic.test.ts"
contains "no test at all is reported" "$(red)" 'no unit test cites a criterion of FEAT-02'
is "a missing report cannot be checked" "$(echo "it('FEAT-02-AC1 x', () => {});" >"$tmp/tests/core/topic.test.ts"; code red "$spec" --results "$tmp/none.json")" 2

echo
echo "passed: $pass, failed: $fail"
[ "$fail" -eq 0 ]
