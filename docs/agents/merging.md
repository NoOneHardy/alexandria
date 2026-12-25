# Merging

## The merge

Run `pnpm merge:pr <n>` without waiting for CI first. It rebases a branch that is behind `develop`, waits for the checks on the new head commit and makes a merge commit with the subject `<PR title> (#<n>)`. CI takes about 4 minutes, so give the command a timeout of 10 minutes or run it in the background.

When it stops, deal with the cause and run it again:

- **A failed check**: fix it in a new commit and push.
- **A failed check in a test the change doesn't touch**: rerun the failed job once with `gh run rerun <run> --failed`. If it passes, the test is flaky: open a follow-up issue naming the test, the failing step and the run link, then run `pnpm merge:pr` again. If it fails again, treat it as a failed check.
- **`DIRTY`**: the branch conflicts with `develop`. Rebase onto `origin/develop` locally and push with `--force-with-lease`. A `pnpm-lock.yaml` conflict resolves by taking `develop`'s `package.json` and lockfile, adding the branch's dependencies back and running `pnpm install`.

Leave `--admin` unused: a blocked merge waits for its checks.

## After every merge

Do this whether you merged the pull request or notice the user did:

1. In a Claude Code session working in the worktree, first leave it with `ExitWorktree` and `keep`: git refuses the main checkout from inside the worktree, and `remove` is refused for a worktree the session did not create.
2. From the main checkout, run `pnpm merge:cleanup <n>`. It refuses unless GitHub reports the pull request as `MERGED`. Then it stops the worktree's e2e stack with its volume, removes only this change's worktree, runs `git pull --prune` on `develop` and deletes the local branch, which still holds the commits from before the rebase.
3. Close the linked issues the merge did not close: a `Refs #<n>` reference does not.
4. Stop the default Compose stack if you started it for the work: `docker compose down`, without `--volumes`.
