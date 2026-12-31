# FEAT-NN · <Feature name>

Copy this file to `docs/specs/FEAT-NN-<slug>.md`, fill it in, and delete this paragraph and every `<!-- -->` note. Check it with `scripts/spec-check.sh lint docs/specs/FEAT-NN-<slug>.md`. How to choose the tier and write a criterion: the `spec` skill.

- **Tier:** quick | full
- **Status:** draft | approved
- **Issue:** <link, or "none">

## Context

<!-- Full spec only; delete the section in a quick spec. Two or three sentences: who needs this and why now. -->

## Requirements

<!--
One list item per criterion, in EARS form, with a result that a test can check: a status code, an
error code, a text the user sees, a number, a row that exists. At most 3 in a quick spec and 7 in a
full one; with more, split the spec. Number them from 1 without gaps and never reuse a number.

  Always:        The <system> shall <result>.
  Event:         When <trigger>, the <system> shall <result>.
  State:         While <state>, the <system> shall <result>.
  Unwanted:      If <unwanted condition>, then the <system> shall <result>.
  Optional part: Where <feature is present>, the <system> shall <result>.
-->

- **FEAT-NN-AC1** — When <trigger>, the <system> shall <result a test can check>.
- **FEAT-NN-AC2** — If <unwanted condition>, then the <system> shall <result a test can check>.

## Unchanged behavior

<!--
What already works and must keep working, where this change could break it. The tests for these
pass before the implementation and after it. With nothing to list, write "- None: <why>".
-->

- **FEAT-NN-UB1** — The <system> shall still <existing result>.

## Out of scope

<!-- What a reader could expect from this feature and will not get. With nothing to list, write "- None: <why>". -->

- <thing this spec does not cover>

## Open questions

<!-- Delete the section when there are none. An approved spec has none. -->

- <question, and who answers it>
