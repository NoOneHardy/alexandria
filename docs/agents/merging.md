# Merging

## Before the merge

1. Run `gh pr view <n> --json mergeStateStatus` before waiting on CI, so a single CI run covers the merge:
   - `BEHIND`: run `gh pr update-branch <n> --rebase`.
   - `DIRTY`: the branch conflicts with `develop`. Rebase onto `origin/develop` locally and push with `--force-with-lease`. A `pnpm-lock.yaml` conflict resolves by taking `develop`'s `package.json` and lockfile, adding the branch's dependencies back and running `pnpm install`.
2. Wait for the required checks to finish on the new head commit: after a force-push or a branch update the merge stays blocked until then. Do not use `--admin`.

## The merge

Run `pnpm merge:pr <n>`. It makes a merge commit with the subject `<PR title> (#<n>)`, waits up to a minute while GitHub still works out the merge status, refuses a PR that is not open, up to date and green, and confirms that GitHub reports it as merged.

## After every merge

Do this whether you merged the pull request or notice the user did, once `gh pr view <n> --json state` reports `MERGED`:

1. Close the linked issues the merge did not close: a `Refs #<n>` reference does not.
2. Stop the Compose stack you started for the work: `docker compose --project-name <E2E_PROJECT> down --volumes` for a worktree's e2e stack, `docker compose down` without `--volumes` for the default one.
3. From the main checkout, remove only this change's worktree with `git worktree remove <path>` and run `git pull --prune` on `develop`.
4. Delete the merged local branch with `git branch -D`: after `gh pr update-branch` it still holds the pre-rebase commits, and `-d` refuses it.
