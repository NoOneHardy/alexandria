# E2E tests

Read this before running the Playwright tests. Before writing or changing one, and to reproduce or fix one that fails only now and then, read [`flaky-e2e.md`](flaky-e2e.md) as well.

## When to run them

- **A change to text the UI shows or copies**, such as the Hand-off Brief: run `pnpm e2e:fresh` before pushing, since the e2e tests assert that text.
- **New or changed specs** run first (`pnpm e2e:fresh e2e/links.spec.ts`), then five times on slowed-down pages (`pnpm e2e:shaken e2e/links.spec.ts --repeat-each=5`), then the whole suite once at the end.
- **A commit that changes only tests, on an open pull request**, needs just `pnpm check` and the changed specs: CI runs the whole suite on it before the merge.

## The order of the tests

The tests of one file run at the same time too, spread over all workers, so a test can't build on the one before it. Only `village.spec.ts` runs one test after another, because its scenes keep the processor busy.

## The commands

- `pnpm e2e:fresh` runs Playwright on a fresh database, the way CI runs it, except that CI uses every core: here half of them stay free for the other worktrees. It rebuilds and starts the stack as the Compose project `alexandria-e2e` on `HTTP_PORT` (default 8080), and empties only that project's volume.
- `pnpm e2e` re-runs Playwright against whatever stack is running on `HTTP_PORT`, and `pnpm e2e:shaken` does so on slowed-down pages.
- After editing one workspace, rebuild just its service:

  ```sh
  docker compose --project-name <E2E_PROJECT> --file compose.yaml --file e2e/compose.yaml up --build --detach --wait <frontend|backend>
  ```

Both `E2E_PROJECT` and `HTTP_PORT` come from the `.env`. `pnpm worktree:add` gives each worktree its own. In the main checkout the default stack holds the port, so stop that first with `docker compose down`, without `--volumes`.

## A failure the change didn't cause

Settle it before the next full run:

- **With a known cause**, fix it in a commit of its own.
- **Otherwise** open an issue naming the test and the failing step, with what the trace in `test-results/` shows. The next run empties that folder.
