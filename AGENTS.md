# Alexandria

A personal idea collector. It's a web app with an accessible UI for adding and reading ideas by hand, and it serves an MCP server so AI agents can add and read ideas too.

## Commands

Use the Node version in `.nvmrc` and the pnpm version in `package.json` (`packageManager`). Run from the repo root:

- `pnpm install --frozen-lockfile`: install all workspaces (`frontend`, `backend`, `common`)
- `pnpm check`: all fast checks (format check, lint, typecheck, test); run before pushing
- `pnpm format:check` / `pnpm format`: check or write Prettier formatting
- `pnpm lint`: ESLint over the whole repo, which takes minutes; while iterating, lint the changed files with `npx eslint <files>`, and the whole repo only after changing `eslint.config.ts`
- `pnpm typecheck`: TypeScript in every workspace
- `pnpm test`: Vitest in every workspace, which takes a few minutes; run it in the background or with a longer timeout
- A change under `common/` reaches every workspace: run `pnpm typecheck` and `pnpm test` before committing it, not only the checks of the workspace you are working in
- One test file: `npx vitest run <file>` in `backend/`, `npx ng test --watch=false --include <file>` in `frontend/`
- `pnpm build`: build every workspace
- `pnpm --filter @alexandria/backend db:generate --name <what_changed>`: generate a named Drizzle migration in `backend/drizzle` from the Drizzle tables in `backend/src/**/*.table.ts`; the backend applies pending migrations on startup. A migration over a table that may hold rows: read `docs/agents/migrations.md` first
- `pnpm e2e:fresh`: Playwright on a fresh database, the way CI runs it. Run it before pushing a change to text the UI shows or copies, such as the Hand-off Brief, since the e2e tests assert that text. It rebuilds and starts the stack as the Compose project `alexandria-e2e` at `http://localhost:8080`, and empties only that project's volume, so stop the default stack first (`docker compose down`, without `--volumes`). When another checkout's stack holds the name or port, give this one its own: `E2E_PROJECT=alexandria-e2e-<issue> HTTP_PORT=<free port> pnpm e2e:fresh`. It uses the `.env` as it is; a new checkout or worktree has none, so start one with `cp .env.e2e .env`. `pnpm e2e` re-runs Playwright against whatever stack is running on `HTTP_PORT`; after editing one workspace, rebuild just its service with `docker compose --project-name alexandria-e2e --file compose.yaml --file e2e/compose.yaml up --build --detach --wait <frontend|backend>`, using your project name and port if you chose them

`pnpm install` also installs a lefthook pre-commit hook that formats and lint-fixes staged files. Run `pnpm format` and lint the changed files once before committing, not after each edit, and fix what lint still reports.

## Agent skills

### Issue tracker

Issues and specs are GitHub issues, managed with the `gh` CLI. Before reading or writing an issue or PR with `gh`, read `docs/agents/issue-tracker.md`: some `gh` flags print less than they seem to.

### Code review

Before running a code review or reporting its findings, read `docs/agents/code-review.md`.

### Triage labels

The five default label names: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Coding standards

How code should be written in this repo. See `CODING_STANDARDS.md`.

### Idea parts and actions

Adding a part of an Idea, like Questions or Assumptions, or an action on one, like Shelve: walk the checklist in `docs/agents/idea-parts.md`.

## Git workflow

- **Default branch** is `develop` (there is no `main`). Branch from it and open pull requests against it.
- **One worktree per branch**: several sessions work on this repo at once, so start every change in a worktree of its own and leave the main checkout on `develop`. From the main checkout, run `git fetch`, then `git worktree add --no-track -b <type>/<issue>-<slug> .claude/worktrees/<issue>-<slug> origin/develop`; a ticket whose blocker isn't merged yet starts from the blocker's branch instead of `origin/develop`. Work inside the worktree (in Claude Code, enter it with `EnterWorktree` and its `path`) and run `pnpm install --frozen-lockfile` there. For e2e, give the worktree its own `E2E_PROJECT` and `HTTP_PORT` (see `pnpm e2e:fresh` above). All worktrees share one stash, so never run a bare `git stash pop`: set work aside in a temporary commit, or tag the stash entry and restore that exact one.
- **Issues**: always create and update GitHub issues with the global `github-issue` skill, which sets the title format.
- **Commits**: always commit with the `commit` skill, in the session itself rather than in a subagent. A new rule (standards text, lint config) gets a commit of its own, apart from the commits that apply it across the code: the maintainer reviews commit by commit and skips the mechanical ones.
- **Pull requests**: one per ticket, also when a spec has several. The maintainer reviews and merges them; merge one yourself only when asked to in this session. A PR that starts from an unmerged blocker's branch names the blocker's PR.
- **Merging pull requests**: always use a merge commit (no squash or rebase). The commit subject is the PR title followed by the PR number in parentheses, with an empty body:
  `gh pr merge <n> --merge --subject "<PR title> (#<n>)" --body ""`
  The merge also needs the branch to be up to date with `develop`. Before waiting on CI, run `gh pr view <n> --json mergeStateStatus`; if it reports `BEHIND`, run `gh pr update-branch <n> --rebase` first, so a single CI run covers the merge. If it reports `DIRTY`, the branch conflicts with `develop`: rebase onto `origin/develop` locally and push with `--force-with-lease`. A `pnpm-lock.yaml` conflict resolves by taking `develop`'s `package.json` and lockfile, adding the branch's dependencies back and running `pnpm install`.
  After a force-push or a branch update the merge stays blocked until the required checks finish on the new head commit. Wait for them; do not use `--admin`.
- **After every merge**, whether you merged the pull request or notice the user did: once `gh pr view <n> --json state` reports `MERGED` (the merge command's own output can't tell: a `BEHIND` branch has failed it with a GraphQL error), close the linked issues if the merge did not close them (a `Refs #<n>` reference does not), then, from the main checkout, remove only this change's worktree with `git worktree remove <path>` and run `git pull --prune` on `develop`. Delete the merged local branch with `git branch -D`, since after `gh pr update-branch` it still holds the pre-rebase commits and `-d` refuses it, and stop any Compose stack you started for the work (`docker compose down`, without `--volumes`).
