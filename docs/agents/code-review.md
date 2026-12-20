# Code review

How a code review runs in this repo, on top of the `code-review` skill.

1. Review the finished work once all of it is committed, and before the first push. Run `git fetch` and `git rebase origin/develop`, then give the reviewers `git diff origin/develop...HEAD` as the diff command. A review against a stale base misses what `develop` gained meanwhile, such as a new form that breaks the change's rules.
2. Run the Standards and Spec reviews as fresh subagents in parallel. The agent that wrote the code does not review its own diff, however short: the author leans toward its own code, and a fresh context reads the diff neutrally. Paste the spec into the Spec reviewer's prompt: the issue body and the parent spec's sections it builds on, such as its testing decisions. A reviewer told only an issue number may fetch a partial spec and judge against that. Ask the Spec reviewer to check every field the parent spec lists for a contract the change creates or touches: a ticket's own wording can leave out a field its parent promises, and the gap surfaces only in a later ticket.
3. Have each reviewer write its full report to the session scratchpad (`review-standards.md`, `review-spec.md`; give it the absolute path) and return that path with its numbered findings. A saved report outlasts a context compaction; one held only in the conversation does not. Have the reviewers run tests and experiment, such as breaking a rule to see its test fail, in a copy of their own, so that the worktree under review stays as it is: `pnpm review:copy <scratchpad>/<name>` makes an installed clone of the last commit, and `rm -rf` on that directory removes it. Give each reviewer the command with its own directory filled in. When the change adds or alters backend behaviour, have the Spec reviewer break each main rule of the spec in its copy, one at a time, and run the specs that cover it. Its report lists every rule it broke with the test that failed, and a rule no test caught is a finding: a diff doesn't show whether the tests were written first or can fail at all.
4. Settle every finding in both reports. Take each one on its own, even when two look alike:
   - **fixed**: commit the fix with `git commit --fixup <commit it corrects>`, or with the `commit` skill if it corrects none of them, and say what changed;
   - **refuted**: give the evidence, such as the test name and file that already covers it. A sibling with the same gap is no evidence: fix the gap in this change and defer the siblings to an issue;
   - **deferred**: say where it goes, such as an issue or a sibling ticket;
   - **asked**: when a Standards finding asks for something the spec's wording rules out, such as a tool name, ask the user which one wins, then update whichever loses, the code or the spec.
5. Once every finding has an outcome, fold the fixes into their commits with `git rebase --autosquash origin/develop`, so that the maintainer reads commits that already hold them, and run the checks again on the result. This rewrite is safe because nothing is pushed yet; a fix after the push is a commit of its own.
6. The final report lists every numbered finding, so that the maintainer knows each one without asking. A table of short titles does not do that. Each finding gets:
   - a heading with its number, a short name and its outcome, such as `### S3 · Comment restates the code · fixed`;
   - one or two sentences on what the finding is: what the reviewer saw, and where;
   - the reasoning behind the outcome, with the commit that holds the fix, the evidence, the issue or the user's answer.

The review is done when every finding in the saved reports has an outcome in the final report, and every asked finding has the user's answer.

## Changes after the review

When the behaviour changes after the review, such as a rule the user adds on reading the report, that change gets a review of its own before the push: commit it apart from the reviewed commits, then run the steps above on it with `git diff <last reviewed commit>..HEAD` as the diff command and the user's request as the spec. A fix for one of the review's own findings needs no second review.
