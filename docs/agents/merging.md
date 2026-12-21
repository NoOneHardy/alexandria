# Merging

## The merge

Run `pnpm merge:pr <n>` without waiting for CI first. It rebases a branch that is behind `develop`, waits for the checks on the new head commit and makes a merge commit with the subject `<PR title> (#<n>)`. CI takes about 4 minutes, so give the command a timeout of 10 minutes or run it in the background.

When it stops, deal with the cause and run it again:

- **A failed check**: fix it in a new commit and push.
- **A failed check in a test the change doesn't touch**: rerun the failed job once with `gh run rerun <run> --failed`. If it passes, the test is flaky: open a follow-up issue naming the test, the failing step and the run link, then run `pnpm merge:pr` again. If it fails again, treat it as a failed check.
- **`DIRTY`**: the branch conflicts with `develop`. Rebase onto `origin/develop` locally and push with `--force-with-lease`. A `pnpm-lock.yaml` conflict resolves by taking `develop`'s `package.json` and lockfile, adding the branch's dependencies back and running `pnpm install`.

Leave `--admin` unused: a blocked merge waits for its checks.

## After every merge

Do this whether you merged the pull request or notice the user did, once `gh pr view <n> --json state` reports `MERGED`:

1. Close the linked issues the merge did not close: a `Refs #<n>` reference does not.
2. Stop the Compose stack you started for the work: `docker compose --project-name <E2E_PROJECT> down --volumes` for a worktree's e2e stack, `docker compose down` without `--volumes` for the default one.
3. In a Claude Code session working in the worktree, first leave it with `ExitWorktree` and `keep`: git refuses the main checkout from inside the worktree, and `remove` is refused for a worktree the session did not create. Then, from the main checkout, remove only this change's worktree with `git worktree remove <path>` and run `git pull --prune` on `develop`.
4. Delete the merged local branch with `git branch -D`: after the script updated the branch, the local one still holds the pre-rebase commits, and `-d` refuses it.
