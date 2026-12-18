# Code review

How a code review runs in this repo, on top of the `code-review` skill.

1. Commit the work first, so each fix below lands in a commit of its own. Then rebase onto `origin/develop` after a `git fetch` and review the diff since `origin/develop`: a review against a stale base misses what `develop` gained meanwhile, such as a new form that breaks the change's rules.
2. Run the Standards and Spec reviews as fresh subagents in parallel. The agent that wrote the code does not review its own diff, however short: the author leans toward its own code, and a fresh context reads the diff neutrally. Paste the spec into the Spec reviewer's prompt: the issue body and the parent spec's sections it builds on, such as its testing decisions. A reviewer told only an issue number may fetch a partial spec and judge against that. Ask the Spec reviewer to check every field the parent spec lists for a contract the change creates or touches: a ticket's own wording can leave out a field its parent promises, and the gap surfaces only in a later ticket.
3. As each report comes back, save it verbatim to the session scratchpad (`review-standards.md`, `review-spec.md`). A saved report outlasts a context compaction; one held only in the conversation does not.
4. Number every finding in both reports. Settle each one on its own, even when two look alike:
   - **fixed**: name the commit;
   - **refuted**: give the evidence, such as the test name and file that already covers it. A sibling with the same gap is no evidence: fix the gap in this change and defer the siblings to an issue;
   - **deferred**: say where it goes, such as an issue or a sibling ticket;
   - **asked**: when a Standards finding asks for something the spec's wording rules out, such as a tool name, ask the user which one wins, then update whichever loses, the code or the spec.
5. The final report lists every numbered finding, so that the maintainer knows each one without asking. A table of short titles does not do that. Each finding gets:
   - a heading with its number, a short name and its outcome, such as `### S3 · Comment restates the code · fixed`;
   - one or two sentences on what the finding is: what the reviewer saw, and where;
   - the reasoning behind the outcome, with its commit, evidence, issue or the user's answer.

The review is done when every finding in the saved reports has an outcome in the final report, and every asked finding has the user's answer.
