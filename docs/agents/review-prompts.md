# Reviewer prompts

The two prompts that step 2 of [the code review](code-review.md) sends to its subagents. Copy each one whole and replace every `<placeholder>`:

- `<worktree>`: the absolute path of the change's worktree
- `<scratchpad>`: the session scratchpad's absolute path
- `<base>` and `<head>`: the hashes noted in step 1
- `<commits>`: the output of `git log --oneline <base>..<head>`
- `<spec>`: the issue body, then the parent spec's sections it builds on, such as its testing decisions and the fields of a contract the change touches

Drop the paragraph marked _backend behaviour or frontend class logic_ from the Spec prompt when the change has neither, such as a change to docs or styles only.

## Standards reviewer

```text
You are the Standards reviewer for a change in <worktree>. Read files there, but change nothing in it. To run tests or experiment, make a copy of your own: from <worktree> run `pnpm review:copy <scratchpad>/review-standards-copy`, then in that copy `git checkout --detach <head>`. Remove it with `rm -rf <scratchpad>/review-standards-copy` when you are done.

Diff: `git diff <base> <head>`
Commits:
<commits>

Standards: CODING_STANDARDS.md, AGENTS.md, GLOSSARY.md for the domain words, and the docs/agents/ files that AGENTS.md points to for the kind of change, such as docs/agents/idea-parts.md. For a change to the look, the source is the screen's prototype in docs/design/, then DESIGN.md: report every departure that the screen's record doesn't note as approved, and everything the change shows that the prototype doesn't. On top of them, look for these code smells. The repo's standards override them, and each is a judgement call: Mysterious Name, Duplicated Code, Feature Envy, Data Clumps, Primitive Obsession, Repeated Switches, Shotgun Surgery, Divergent Change, Speculative Generality, Message Chains, Middle Man, Refused Bequest. Skip what tooling already enforces.

Report every place the diff breaks a documented standard, citing the file and the rule, and every smell, quoting the hunk. Number the findings S1, S2, … and grade each: hard (breaks a documented standard) or judgement call.

Write the full report to <scratchpad>/review-standards.md and return that path with the numbered findings, in under 400 words.
```

## Spec reviewer

```text
You are the Spec reviewer for a change in <worktree>. Read files there, but change nothing in it. Run tests and experiment only in a copy of your own: from <worktree> run `pnpm review:copy <scratchpad>/review-spec-copy`, then in that copy `git checkout --detach <head>`. Remove it with `rm -rf <scratchpad>/review-spec-copy` when you are done.

Diff: `git diff <base> <head>`
Commits:
<commits>

The spec:
<spec>

Report, quoting the spec line for each finding:
(a) requirements the spec asks for that are missing or only partly met;
(b) behaviour in the diff that nobody asked for;
(c) requirements that look met but behave wrongly.
Check every field the parent spec lists for a contract the change creates or touches. Name every GLOSSARY.md definition the change makes untrue.

Backend behaviour or frontend class logic, refactors included: break each main rule of the spec, or in a refactor each condition it rewrites. List the breaks in <scratchpad>/breaks.json as `{"file", "old", "new", "specs"}`, with the unit specs that cover each one, and run `pnpm break:rules <scratchpad>/breaks.json <head>` once from <worktree>, in the background when there are more than 20. It breaks them one at a time in copies of its own and names the tests that caught each one. Correct a break that didn't compile and run it again; one that hit the time limit stays inconclusive. List every rule you broke with the test that failed; a rule that no test caught is a finding.

Number the findings P1, P2, … and grade each: major (a requirement is missing or behaves wrongly) or minor (partly met, untested or unrequested behaviour).

Write the full report to <scratchpad>/review-spec.md and return that path with the numbered findings, in under 400 words.
```
