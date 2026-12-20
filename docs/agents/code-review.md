# Code review

How a code review runs in this repo, on top of the `code-review` skill.

1. Review the finished work once all of it is committed, and before the first push. If it touches styles or moves markup, first compare the screens as in [Comparing the screens](#comparing-the-screens). Run `git fetch` and `git rebase origin/develop`, then note the base (`git rev-parse origin/develop`) and the head (`git rev-parse HEAD`) and give the reviewers `git diff <base> <head>` with both hashes as the diff command. The hashes keep the review on one state of the code while you already commit fixes for the first report. A review against a stale base misses what `develop` gained meanwhile, such as a new form that breaks the change's rules.
2. Run the Standards and Spec reviews as fresh subagents in parallel. The agent that wrote the code does not review its own diff, however short: the author leans toward its own code, and a fresh context reads the diff neutrally. Paste the spec into the Spec reviewer's prompt: the issue body and the parent spec's sections it builds on, such as its testing decisions. A reviewer told only an issue number may fetch a partial spec and judge against that. Ask the Spec reviewer to check every field the parent spec lists for a contract the change creates or touches: a ticket's own wording can leave out a field its parent promises, and the gap surfaces only in a later ticket. Ask it also to name every `GLOSSARY.md` definition the change makes untrue, as the Village's "every Idea as a Building" turned untrue once merged originals left it. Issues, tests and UI texts take their wording from the glossary, and the maintainer decides its definitions, so such a finding is settled as asked.
3. Have each reviewer write its full report to the session scratchpad (`review-standards.md`, `review-spec.md`; give it the absolute path) and return that path with its numbered findings. A saved report outlasts a context compaction; one held only in the conversation does not. Have each reviewer grade its own findings, since it has no stake in the code: **hard** (breaks a documented standard) or **judgement call** for Standards, **major** (a requirement is missing or behaves wrongly) or **minor** (partly met, untested or unrequested behaviour) for Spec. Have each reviewer read files, run tests and experiment, such as breaking a rule to see its test fail, only in a copy of its own, so that neither the reviewers nor the author change the code under the other: `pnpm review:copy <scratchpad>/<name>` makes an installed clone, `git checkout --detach <head>` in it selects the reviewed commit, and `rm -rf` on that directory removes it. Give each reviewer both commands with its own directory and the hash filled in. When the change adds or alters backend behaviour or frontend class logic (services, pipes, validation, computed state), have the Spec reviewer break each main rule of the spec in its copy, one at a time, and run the specs that cover it under `timeout 60`: a broken rule can loop forever, and a run that hits the limit counts as inconclusive, neither caught nor missed. Its report lists every rule it broke with the test that failed, and a rule no test caught is a finding: a diff doesn't show whether the tests were written first or can fail at all.
4. Settle every finding in both reports. Take each one on its own, even when two look alike, and settle all you can before asking the user about the rest:
   - **fixed**: commit the fix with `git commit --fixup <commit it corrects>`, or with the `commit` skill if it corrects none of them, and say what changed;
   - **refuted**: give the evidence, such as the test name and file that already covers it. A sibling with the same gap is no evidence: fix the gap in this change and defer the siblings to an issue;
   - **deferred**: say where it goes, such as an issue or a sibling ticket;
   - **asked**: the decision is the user's, such as when a Standards finding asks for something the spec's wording rules out, like a tool name. Ask with the `AskUserQuestion` form, the recommended option first. The form may hide the text before it, so each question says by itself what the finding is, what the reviewer saw and what each option changes. Apply the answers right away; where the code and the spec disagree, update whichever loses. A question that doesn't fit a form, such as one that needs a free-form answer, goes in the report's Questions section.
5. Once every finding has an outcome and the form's answers are applied, fold the fixes into their commits, so that the maintainer reads commits that already hold them. Then move the branch onto the latest `develop`. These are two rebases, so that a conflict has one cause and each result can be verified:
   1. Note the head with `git rev-parse HEAD` and run `git rebase --autosquash $(git merge-base origin/develop HEAD)`. `git diff <noted head> HEAD` is empty afterwards: the folding changed no content.
   2. Run `git fetch` and `git rebase origin/develop`. Before resolving a conflict, read what `develop` changed in that file (`git log -p ORIG_HEAD..origin/develop -- <file>`) and apply the branch's change to `develop`'s version. `git diff --stat origin/develop...HEAD` then lists only files this change is about.

   Run the checks again on the result. This rewrite is safe because nothing is pushed yet; a fix after the push is a commit of its own.

6. Send the final report in the format below.

The review is done when every finding in the saved reports has an outcome in the final report, and every asked finding has the user's answer. Push only then.

## Comparing the screens

With the change committed, run `pnpm screenshots <scratchpad>/after`, then `git switch --detach origin/develop`, `pnpm screenshots <scratchpad>/before` and `git switch -`. Each run rebuilds and empties the e2e stack and saves the main screens in dark and light mode. On unchanged code the pictures are identical byte for byte, so look at every pair that `cmp` reports as different: a difference the ticket doesn't ask for is a bug to fix before the review. Look at a screen or state the script doesn't open, such as an open dialog, separately.

## The final report

This format replaces the aggregate step of the `code-review` skill, including its rule against reranking.

```md
## Standards

- **S3 · Comment restates the code** · fixed · hard
  The comment above `saveIdea` in `idea.service.ts` repeats the function's name.
  Removed it, in abc1234.
- **S1 · Possible duplicated code** · refuted · judgement call
  ...

## Spec

- **P2 · Missing empty state** · asked · major
  ...

## Questions

- **P2 · Missing empty state**
  ...

Standards: 2 findings, 1 fixed, 1 refuted. Spec: 1 finding, 1 asked.
```

- **Entry**: one for every numbered finding, so that the maintainer knows each one without asking. It has the finding's number and short name in bold, then its outcome and its grade. On a new line within the same entry follow one or two sentences on what the reviewer saw and where, then the reasoning behind the outcome, with the commit that holds the fix, the evidence, the issue or the user's answer and what came of it. While its question is still open, the reasoning says why the decision is the user's and points to Questions.
- **Order**: Standards and Spec are separate lists, each sorted by outcome (fixed, asked, deferred, refuted), then by grade (hard before judgement call, major before minor), then by effect on the code, biggest first. Every finding keeps the number and the grade its reviewer gave it, also when it is refuted. A finding the user decided stays `asked`, even when the answer led to a fix.
- **Questions**: only the asked findings whose question doesn't fit a form, each with the question, the options and a recommended answer. Leave the section out when there are none. Once the user has answered, apply the answers, repeat step 5 and report only those findings again.
- **Summary**: the last line gives the totals per axis and outcome.

## Changes after the review

When the behaviour changes after the review, such as a rule the user adds on reading the report, that change gets a review of its own before the push: commit it apart from the reviewed commits, then run the steps above on it with `git diff <last reviewed commit>..HEAD` as the diff command and the user's request as the spec. A fix for one of the review's own findings needs no second review.
