# Alexandria

A personal idea collector. It's a web app with an accessible UI for adding and reading ideas by hand, and it serves an MCP server so AI agents can add and read ideas too.

## Commands

Use the Node version in `.nvmrc` and the pnpm version in `package.json` (`packageManager`). Run from the repo root:

- `pnpm install --frozen-lockfile`: install all workspaces (`frontend`, `backend`, `common`)
- `pnpm check`: all fast checks (format check, lint, typecheck, test); run before pushing. Only one runs at a time across the worktrees, and the next waits up to 5 minutes for its turn, so give the command a timeout of 10 minutes
- `pnpm format:check` / `pnpm format`: check or write Prettier formatting
- `pnpm lint`: ESLint, Stylelint and the dependency checks over the whole repo; while iterating, lint only the changed files with `npx eslint <files>`
- `pnpm typecheck`: TypeScript in every workspace
- `pnpm test`: Vitest in every workspace
- A change under `common/` reaches every workspace: run `pnpm typecheck` and `pnpm test` before committing it, not only the checks of the workspace you are working in
- One test file: `npx vitest run <file>` in `backend/`, `npx ng test --watch=false --include <file>` in `frontend/`
- `pnpm build`: build every workspace
- `pnpm --filter @alexandria/backend db:generate --name <what_changed>`: generate a named Drizzle migration in `backend/drizzle` from the Drizzle tables in `backend/src/**/*.table.ts`; the backend applies pending migrations on startup. A migration over a table that may hold rows: read `docs/agents/migrations.md` first
- `pnpm e2e:fresh`: Playwright on a fresh database, the way CI runs it. Run it before pushing a change to text the UI shows or copies, such as the Hand-off Brief, since the e2e tests assert that text. Run new or changed specs first (`pnpm e2e:fresh e2e/links.spec.ts`), then the whole suite once at the end. On an open pull request, a commit that changes only tests needs just `pnpm check` and the changed specs: CI runs the whole suite on it before the merge. A failure the change didn't cause gets settled before the next full run: with a known cause, fix it in a commit of its own; otherwise open an issue naming the test and the failing step, with what the trace in `test-results/` shows, since the next run empties that folder. To reproduce or fix a flaky test, read `docs/agents/flaky-e2e.md` first. It rebuilds and starts the stack as the Compose project `alexandria-e2e` on `HTTP_PORT` (default 8080), and empties only that project's volume. Both `E2E_PROJECT` and `HTTP_PORT` come from the `.env`; `pnpm worktree:add` gives each worktree its own, while in the main checkout the default stack holds the port, so stop that first (`docker compose down`, without `--volumes`). `pnpm e2e` re-runs Playwright against whatever stack is running on `HTTP_PORT`; after editing one workspace, rebuild just its service with `docker compose --project-name <E2E_PROJECT> --file compose.yaml --file e2e/compose.yaml up --build --detach --wait <frontend|backend>`

Change code with the Edit and Write tools. For replacements across several files, `pnpm replace:text <edits.json>` takes a list of `{"file", "old", "new"}` and writes only when every `old` is found exactly once, so a miss leaves no file changed.

`pnpm install` also installs a lefthook pre-commit hook that formats and lint-fixes staged files. Run `pnpm format` and lint the changed files once before committing, not after each edit, and fix what lint still reports.

## Agent skills

### Issue tracker

Issues and specs are GitHub issues, managed with the `gh` CLI. Before reading or writing an issue or PR with `gh`, read `docs/agents/issue-tracker.md`: some `gh` flags print less than they seem to.

### Code review

Before running a code review or reporting its findings, read `docs/agents/code-review.md`.

### Triage labels

Before labelling an issue, also one you create, read `docs/agents/triage-labels.md`: an issue with an open decision gets `needs-info`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Coding standards

How code should be written in this repo. See `CODING_STANDARDS.md`.

### Idea parts and actions

Adding a part or a field of an Idea, like Questions or Scale, a kind or field of its Contributions, an action on one, like Shelve, or a feature of its own that concerns Ideas, like Proposals: start at `docs/agents/idea-parts.md`, which says which checklist fits.

## Git workflow

- **Default branch** is `develop` (there is no `main`). Branch from it and open pull requests against it.
- **One worktree per branch**: several sessions work on this repo at once, so start every change in a worktree of its own and leave the main checkout on `develop`. `pnpm worktree:add <type>/<issue>-<slug>` creates it from the latest `origin/develop`, ready for the checks and e2e, and prints its path; for a ticket whose blocker isn't merged yet, pass the blocker's branch as a second argument. Work inside the worktree (in Claude Code, enter it with `EnterWorktree` and its `path`). All worktrees share one stash, so never run a bare `git stash pop`: set work aside in a temporary commit, or tag the stash entry and restore that exact one.
- **Issues**: always create and update GitHub issues with the global `github-issue` skill, which sets the title format.
- **Commits**: always commit with the `commit` skill, in the session itself rather than in a subagent. Commit each unit of work as soon as its tests pass, before starting the next one and before the code review; this overrides the `implement` skill, which commits only after the review. An e2e flow that spans units lands with the last of them; each earlier unit commits with the checks that cover it alone. A new rule (standards text, lint config) gets a commit of its own, apart from the commits that apply it across the code: the maintainer reviews commit by commit and skips the mechanical ones.
- **Pull requests**: one per ticket, also when a spec has several. Once the review is settled and the checks pass, push the branch and open the PR without asking; this overrides the `commit` skill, which pushes only when asked. Then wait for the maintainer: merge only with their approval, which they may already have given earlier in this session. A PR that starts from an unmerged blocker's branch names the blocker's PR.
- **Merging**: before merging a pull request, and when you notice that the user merged one, read `docs/agents/merging.md`. It holds the merge command and the cleanup after it.
