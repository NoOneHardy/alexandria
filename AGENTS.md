# Alexandria

A personal idea collector. It's a web app with an accessible UI for adding and reading ideas by hand, and it serves an MCP server so AI agents can add and read ideas too.

## Commands

Use the Node version in `.nvmrc` and the pnpm version in `package.json` (`packageManager`). Run from the repo root:

- `pnpm install --frozen-lockfile`: install all workspaces (`frontend`, `backend`, `common`)
- `pnpm check`: all fast checks (format check, lint, typecheck, test); run before pushing. Only one runs at a time across the worktrees, and the next waits up to 5 minutes for its turn, so give the command a timeout of 10 minutes
- `pnpm format:check` / `pnpm format`: check or write Prettier formatting
- `pnpm lint`: ESLint, Stylelint, the dependency checks and the check that keeps Angular Material out, over the whole repo; while iterating, lint only the changed files with `npx eslint <files>`, and changed frontend files also with `pnpm lint:angular-material`
- `pnpm typecheck`: TypeScript in every workspace
- `pnpm test`: Vitest in every workspace
- A change under `common/` reaches every workspace: run `pnpm typecheck` and `pnpm test` before committing it, not only the checks of the workspace you are working in
- One test file: `npx vitest run <file>` in `backend/`, `npx ng test --watch=false --include <file>` in `frontend/`
- `pnpm build`: build every workspace
- `pnpm --filter @alexandria/backend db:generate --name <what_changed>`: generate a named Drizzle migration in `backend/drizzle` from the Drizzle tables in `backend/src/**/*.table.ts`; the backend applies pending migrations on startup. A migration over a table that may hold rows: read `docs/agents/migrations.md` first
- `pnpm screenshots:compare <new directory>`: the main screens before and after the branch's changes. Use it for a change that touches styles or moves markup
- `pnpm prototype:compare <new directory> [screen …]`: the app beside a prototype whose screens are being built, with every measured difference. Before building a screen that has a prototype, read `docs/agents/prototype-comparison.md`
- `pnpm e2e:fresh`: Playwright on a fresh database, the way CI runs it. Before running the e2e tests, and before pushing a change to text the UI shows or copies, read `docs/agents/e2e.md`

Change code with the Edit and Write tools. For replacements across several files, `pnpm replace:text <edits.json>` takes a list of `{"file", "old", "new"}` and writes only when every `old` is found exactly once, so a miss leaves no file changed.

`pnpm install` also installs a lefthook pre-commit hook that formats and lint-fixes staged files. Run `pnpm format` and lint the changed files once before committing, not after each edit, and fix what lint still reports.

## Agent skills

### Issue tracker

Issues and specs are GitHub issues, managed with the `gh` CLI. Before reading or writing an issue or PR with `gh`, read `docs/agents/issue-tracker.md`: some `gh` flags print less than they seem to.

### Code review

Before running a code review or reporting its findings, read `docs/agents/code-review.md`.

### Triage labels

The labels are named as in the skills. `ready-for-agent` means every decision in the issue is settled: an issue that still calls something open or undecided, also one you create, gets `needs-info` until the maintainer decides it and writes the answer into the issue.

### Domain words and decisions

- Name a domain concept as `GLOSSARY.md` does in everything you write, issue titles and test names included, and never by a synonym it avoids. If it lacks the concept, either reconsider the word or note the gap for `/domain-modeling`.
- Before working in an area, read the ADRs in `docs/adr/` that touch it. When your output contradicts one, say so, with why it is worth reopening.

### Coding standards

How code should be written in this repo. See `CODING_STANDARDS.md`.

### Look

The running app and `DESIGN.md` are the sources for how a screen looks. A new prototype, `docs/design/<screen>/prototype.html`, counts before both until its screens are built. Before changing how a screen looks, read `DESIGN.md` § Which source counts and the screen's record in `docs/design/`.

- Without a prototype: a built screen keeps its look unless the issue or the maintainer asks for a change. What is new follows `DESIGN.md` and looks like the same part on other screens. Ask the maintainer when neither shows it.
- With a prototype: build it like the prototype. A departure needs the maintainer's approval first, and is then noted in the screen's record under "Departures from the prototype". Ask before removing something the app shows and the prototype doesn't.
- A new or changed rule of the shared look goes into `DESIGN.md` with the change that brings it.

### Idea parts and actions

Adding a part or a field of an Idea, like Questions or Scale, a kind or field of its Contributions, an action on one, like Shelve, or a feature of its own that concerns Ideas, like Proposals: start at `docs/agents/idea-parts.md`, which says which checklist fits.

## Git workflow

- **Default branch** is `develop` (there is no `main`). Branch from it and open pull requests against it.
- **One worktree per branch**: several sessions work on this repo at once, so start every change in a worktree of its own and leave the main checkout on `develop`. `pnpm worktree:add <type>/<issue>-<slug>` creates it from the latest `origin/develop`, ready for the checks and e2e, and prints its path; for a ticket whose blocker isn't merged yet, pass the blocker's branch as a second argument. Work inside the worktree (in Claude Code, enter it with `EnterWorktree` and its `path`). All worktrees share one stash, so never run a bare `git stash pop`: set work aside in a temporary commit, or tag the stash entry and restore that exact one.
- **Issues**: always create and update GitHub issues with the global `github-issue` skill, which sets the title format.
- **Commits**: always commit with the `commit` skill, in the session itself rather than in a subagent. Commit each unit of work as soon as its tests pass, before starting the next one and before the code review; this overrides the `implement` skill, which commits only after the review. An e2e flow that spans units lands with the last of them; each earlier unit commits with the checks that cover it alone. A new rule (standards text, lint config) gets a commit of its own, apart from the commits that apply it across the code: the maintainer reviews commit by commit and skips the mechanical ones.
- **Pull requests**: one per ticket, also when a spec has several. Once the review is settled and the checks pass, push the branch and open the PR without asking; this overrides the `commit` skill, which pushes only when asked. Then wait for the maintainer: merge only with their approval, which they may already have given earlier in this session. A PR that starts from an unmerged blocker's branch names the blocker's PR.
- **Merging**: before merging a pull request, and when you notice that the user merged one, read `docs/agents/merging.md`. It holds the merge command and the cleanup after it.
