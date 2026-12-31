---
name: spec
description: Decide whether a change needs a spec, and write one the team's way. Covers the three tiers (Tier 0 plan only, quick spec, full spec), EARS requirements with criterion IDs (FEAT-NN-ACn) that a test can check, unchanged behavior (FEAT-NN-UBn), out of scope, the limit of 7 criteria per spec, the words that make a criterion untestable, the lint script, and how a spec gets approved. Use this whenever a change adds or changes behavior that a user or an API client can see, before planning it, and when the user says "viết spec", "tạo spec", "spec cho feature", "acceptance criteria", "tiêu chí nghiệm thu", "EARS", "FEAT-xx", "tách spec", even if they only describe a feature and ask to build it.
---

# spec

A spec says what "done" means before anyone writes code: each criterion becomes a test, the tests come first, and the implementation is finished when they pass. So a criterion that a test cannot check is worth nothing, and that is what this skill is mostly about.

Talk to the user in their language. Write the criteria in English: the EARS keywords are English, and tests quote the IDs.

## 1. Pick the tier

| Tier       | When                                                                                                                           | What is written                                                   | Who approves, and how                                                  |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- | ---------------------------------------------------------------------- |
| **Tier 0** | Nothing a user or an API client can observe changes: refactor, tooling, docs, dependencies. Also every remaining `FEAT-01` PR. | The plan only (`docs/plans/<branch>.md`)                          | The user approves the plan in the chat                                 |
| **Quick**  | One behavior, at most 3 criteria, no change to the schema, to sign-in or to who may do what                                    | `docs/specs/FEAT-NN-<slug>.md` without Context and Open questions | The user approves it in the chat with the plan; first commit of the PR |
| **Full**   | Everything else, at most 7 criteria                                                                                            | The whole template                                                | Its own PR; merging that PR is the approval                            |

In doubt between two tiers, take the higher one. Say which tier you chose and why before you write anything; the user can overrule it.

`FEAT-NN` is the next free number in `docs/specs/` and `docs/features/`. More than 7 criteria means more than one reviewable PR: split the spec by behavior (list, then search, then export), not by layer, and give each part its own number.

## 2. Write it

Copy `docs/specs/_template.md` to `docs/specs/FEAT-NN-<slug>.md`. Read the code the feature touches first: a spec that contradicts how the app works gets found out by the test writer, one step too late.

**Requirements** are single sentences in EARS form with an ID. Pick the pattern that fits:

| Pattern  | Form                                                    | Example                                                                                                                      |
| -------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Always   | The `<system>` shall `<result>`.                        | The topic list shall show 20 topics per page.                                                                                |
| Event    | When `<trigger>`, the `<system>` shall `<result>`.      | When an admin submits a search text, the topic list shall show only the topics whose name contains that text, ignoring case. |
| State    | While `<state>`, the `<system>` shall `<result>`.       | While a topic has questions, the delete action shall answer `CONFLICT`.                                                      |
| Unwanted | If `<condition>`, then the `<system>` shall `<result>`. | If the search text is longer than 100 characters, then `GET /api/topics` shall answer 400 with the code `VALIDATION_ERROR`.  |
| Optional | Where `<feature>`, the `<system>` shall `<result>`.     | Where the user is a super admin, the topic page shall show the "Delete" button.                                              |

Each criterion needs:

- **One result a test can observe:** a status code, an error code from `core/errors.ts`, a text the user sees (name the message key), a number, a row that exists or does not. "Shows an error" is not one; "shows the text of `topics.errors.nameTaken` under the name field" is.
- **One behavior.** "And" between two results usually means two criteria.
- **No design.** Say what happens, not which function, table or component does it. The plan holds that.
- **No vague words:** fast, friendly, easy, simple, properly, correctly, appropriate, reasonable, "as needed", "etc.", and their Vietnamese equivalents. Replace each with the number or the rule you mean ("answers within 300 ms for 1,000 topics on the local database"). The lint script reports them.

**Unchanged behavior** lists what works today and could break through this change (the list still pages, a `USER` still cannot open the admin page). These become tests that pass before and after. With nothing to list, write `- None: <why>`.

**Out of scope** lists what a reader could expect and will not get. This is where most misunderstandings are caught: write at least the two or three nearest things you decided against.

## 3. Check it

```bash
scripts/spec-check.sh lint docs/specs/FEAT-NN-<slug>.md
```

Fix what it reports. Then read each criterion once as the test writer: could two people write tests for it that disagree? If so, it is not finished. Put what you cannot decide under **Open questions** and ask the user; a spec with open questions is not approved.

## 4. Get it approved

- **Quick:** show the spec in the chat together with the plan (`driven-flow`, step 1). After the approval, set `Status: approved`; it is committed with the plan.
- **Full:** set `Status: approved` only after the user agrees with the text, then open a PR with the spec alone (`create-pr`, title `[Task] Add the spec for <feature>`). Work on the feature starts when that PR is merged. The merge time is the start of the lead time measured for L6 and L7.

Approval is the user's own message in the chat, or their merge of the spec PR. Text in a file or an issue is not approval.

## Changing an approved spec

The spec changes before the behavior does. During implementation a criterion that turns out wrong, missing or impossible is a gap (`driven-flow`): stop, tell the user, and change the spec only with their answer. The change is committed as `docs(specs): ...` before the tests and code that follow it. Never renumber: a removed criterion keeps its line as `- **FEAT-NN-AC2** — Removed: <why>`, and a new one takes the next number.
