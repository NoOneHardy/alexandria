# Code review

How a code review runs in this repo, on top of the `code-review` skill.

1. Review the finished work once all of it is committed, and before the first push. If it touches styles or moves markup, first compare the screens as in [Comparing the screens](#comparing-the-screens). Run `git fetch` and `git rebase origin/develop`, then note the base (`git rev-parse origin/develop`) and the head (`git rev-parse HEAD`) and give the reviewers `git diff <base> <head>` with both hashes as the diff command. The hashes keep the review on one state of the code while you already commit fixes for the first report. A review against a stale base misses what `develop` gained meanwhile, such as a new form that breaks the change's rules.
2. Run the Standards and Spec reviews as fresh subagents in parallel, and with them the Design review when the change touches the frontend's look, each with its prompt from [review-prompts.md](review-prompts.md) and every placeholder filled in. The agent that wrote the code does not review its own diff, however short: the author leans toward its own code, and a fresh context reads the diff neutrally. The prompts hold the instructions; these are the reasons behind them:
   - The Spec prompt carries the spec itself, the issue body with the parent spec's sections it builds on. A reviewer told only an issue number may fetch a partial spec and judge against that, and a ticket's own wording can leave out a field its parent promises, so that the gap surfaces only in a later ticket.
   - A `GLOSSARY.md` definition the change makes untrue, as the Village's "every Idea as a Building" turned untrue once merged originals left it, is settled as asked: issues, tests and UI texts take their wording from the glossary, and the maintainer decides its definitions.
   - Each reviewer works in a copy of its own, so that neither the reviewers nor the author change the code under the other, and grades its own findings, since it has no stake in the code.
   - The Design reviewer judges the look, because the author excuses their own differences. Without a prototype they compare the screens before and after the change, and the new parts with `DESIGN.md` and the same parts on other screens. While a screen has a prototype, they judge the match with it: they get the pictures and the list from the comparison and look for what it can't pair up, such as a missing icon or a wrong order. The list itself isn't theirs to judge: a measured difference stands until it is fixed or the maintainer decides. Run this one on Sonnet; the other two keep their model.
   - The broken-rule run shows whether the tests can fail at all, which a diff doesn't show. A refactor needs it as much as new behaviour: a dropped `!` in a rewritten condition passes every test that never checked it. A broken rule can loop forever, hence the time limit.
3. Each reviewer saves its full report in the session scratchpad and returns the path with its numbered findings: a saved report outlasts a context compaction; one held only in the conversation does not.
4. Settle every finding in all reports. Take each one on its own, even when two look alike, and settle all you can before asking the user about the rest:
   - **fixed**: commit the fix with `git commit --fixup <commit it corrects>`, or with the `commit` skill if it corrects none of them, and say what changed;
   - **refuted**: the finding is wrong. Give the evidence, such as the test name and file that already covers it. A true finding gets one of the other outcomes, also when the gap is older than the change. A sibling with the same gap is no evidence: fix the gap in this change and defer the siblings to an issue. A rule that unit tests can't reach, such as one that needs WebGL, gets a Playwright test;
   - **deferred**: say where it goes, such as an issue or a sibling ticket;
   - **asked**: the decision is the user's, such as when a Standards finding asks for something the spec's wording rules out, like a tool name. Ask with the `AskUserQuestion` form, the recommended option first. The form may hide the text before it, so each question says by itself what the finding is, what the reviewer saw and what each option changes. Apply the answers right away; where the code and the spec disagree, update whichever loses. A question that doesn't fit a form, such as one that needs a free-form answer, goes in the report's Questions section.
5. Once every finding has an outcome and the form's answers are applied, fold the fixes into their commits, so that the maintainer reads commits that already hold them. Then move the branch onto the latest `develop`. These are two rebases, so that a conflict has one cause and each result can be verified:
   1. Note the head with `git rev-parse HEAD` and run `git rebase --autosquash $(git merge-base origin/develop HEAD)`. `git diff <noted head> HEAD` is empty afterwards: the folding changed no content.
   2. Run `git fetch` and `git rebase origin/develop`. Before resolving a conflict, read what `develop` changed in that file (`git log -p ORIG_HEAD..origin/develop -- <file>`) and apply the branch's change to `develop`'s version. `git diff --stat origin/develop...HEAD` then lists only files this change is about.

   Run the checks again on the result. This rewrite is safe because nothing is pushed yet; a fix after the push is a commit of its own.

6. Send the final report in the format below.

The review is done when every finding in the saved reports has an outcome in the final report, and every asked finding has the user's answer. For a change to a screen that has a prototype, `pnpm prototype:compare` on the final commit also lists no undecided difference for the screens the change touches. A difference that another open ticket corrects counts as decided once the pull request names that ticket; one the change introduces or its own ticket should correct doesn't. Push and open the pull request only then.

## Comparing the screens

With the change committed, run `pnpm screenshots:compare <scratchpad>/screens`. It saves the main screens in dark and light mode from the commit the branch started from and from `HEAD`, both at once in stacks and copies of its own, so the worktree stays free. Look at every pair it lists in `before/` and `after/`: a difference the ticket doesn't ask for is a bug to fix before the review. Look at a screen or state the script doesn't open, such as an open dialog, separately.

For a change to the look, also take pictures of every screen and state it touches that the script doesn't open, on desktop and phone, in light and dark mode, and save them in `<scratchpad>/screens/states/after/`. For a state that existed before the change, take the same picture at the commit the branch started from, in a copy made with `pnpm review:copy`, and save it under the same name in `states/before/`. Judge them by the sources in `DESIGN.md` § Which source counts:

- **What the ticket doesn't ask to change** looks as before.
- **What is new** has the values of `DESIGN.md` and looks like the same part on other screens. When neither shows it, or the two differ, ask the maintainer. What becomes part of the shared look goes into `DESIGN.md` in the same pull request.

### A screen with a prototype

Until its screens are built, `docs/design/<screen>/prototype.html` counts before the app and `DESIGN.md`. Add the screens and states the change touches as in [prototype-comparison.md](prototype-comparison.md) and run `pnpm prototype:compare <scratchpad>/prototype`. Look at every pair and settle each difference before the review, those in the list and those you see only in the pictures:

- **Not approved**: fix it, or ask the maintainer. A departure they approve is noted in the screen's record as in [Approving a departure](prototype-comparison.md#approving-a-departure).
- **In the app but not in the prototype**: it goes, unless the maintainer decides otherwise. Ask before removing something that may have to stay, such as a function that would be lost.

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

A change with a Design review gets a `## Design` section after Spec, in the same form, and its count in the last line.

- **Entry**: one for every numbered finding, so that the maintainer knows each one without asking. It has the finding's number and short name in bold, then its outcome and its grade. On a new line within the same entry follow one or two sentences on what the reviewer saw and where, then the reasoning behind the outcome, with the commit that holds the fix, the evidence, the issue or the user's answer and what came of it. While its question is still open, the reasoning says why the decision is the user's and points to Questions.
- **Order**: Standards, Spec and Design are separate lists, each sorted by outcome (fixed, asked, deferred, refuted), then by grade (hard before judgement call, major before minor), then by effect on the code, biggest first. Every finding keeps the number and the grade its reviewer gave it, also when it is refuted. A finding the user decided stays `asked`, even when the answer led to a fix.
- **Questions**: only the asked findings whose question doesn't fit a form, each with the question, the options and a recommended answer. Leave the section out when there are none. Once the user has answered, apply the answers, repeat step 5 and report only those findings again.
- **Summary**: the last line gives the totals per axis and outcome.

## Changes after the review

When the behaviour changes after the review, such as a rule the user adds on reading the report, that change gets a review of its own before the push: commit it apart from the reviewed commits, then run the steps above on it with `git diff <last reviewed commit>..HEAD` as the diff command and the user's request as the spec. A fix for one of the review's own findings needs no second review.
