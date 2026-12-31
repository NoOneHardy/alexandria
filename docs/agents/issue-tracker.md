# Issue tracker: GitHub

Issues and specs for this repo live as GitHub issues, managed with the `gh` CLI.

## Conventions

- **Read an issue**: `gh issue view <number> --json number,title,body,labels,comments`. The `--comments` flag prints only the comments, so on an issue without any it prints nothing.
- **Sub-issue**: `gh issue create --parent <parent> ...`, or `gh issue edit <parent> --add-sub-issue <child>` afterwards (`gh` 2.94+). Older `gh`: `gh api --method POST repos/<owner>/<repo>/issues/<parent>/sub_issues -F sub_issue_id=<child-db-id>`. Without sub-issues, put `Part of #<parent>` at the top of the child body.
- **Blocking**: GitHub's **native issue dependencies**, the canonical, UI-visible representation. Add an edge with `gh api --method POST repos/<owner>/<repo>/issues/<child>/dependencies/blocked_by -F issue_id=<blocker-db-id>`. GitHub reports `issue_dependencies_summary.blocked_by` (open blockers only, the live gate). Where dependencies aren't available, fall back to a `Blocked by: #<n>, #<n>` line at the top of the child body.
- **Database id**, which both `gh api` calls take: `gh api repos/<owner>/<repo>/issues/<n> --jq .id`, _not_ the `#number` or `node_id`.
- **Create or edit a pull request**: write the body to a file and pass it with `--body-file <file>`. `gh pr view` prints a hint about `gh event listen` on stderr, so a body built from captured output can pick it up.

**PRs as a request surface: no.** _(`/triage` reads this flag.)_

## When a skill says "publish to the issue tracker"

Create a GitHub issue.

A spec's testing decisions name only seams `CODING_STANDARDS.md` § Testing allows. Rendering, such as a counter or an error message, belongs in Playwright.

Before creating the issue, check each of its domain words against `GLOSSARY.md`, the quoted UI text included, because the implementation copies the wording. "Empty plot" for an empty Village was wrong, for example: a Plot is the place of one Idea.

## Wayfinding operations

Used by `/wayfinder`: see [wayfinder.md](wayfinder.md).
