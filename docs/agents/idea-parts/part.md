# Adding a part of an Idea

A **part** is something an Idea holds a list of, with its own id and Contributions: Questions and Assumptions are the prior art. Copy the Assumptions feature (#58) file by file; `git grep -il assumption -- common backend frontend e2e` finds every place it touches. `<part>` stands for the part's name in kebab-case. For a list of records with a page of their own, which the Idea only links, copy Problems instead (`components/idea-problems/`).

Below is what the copy doesn't tell you, and what is easily missed.

## Decide first

- [ ] The length limit of each text field: the spec sets it. A limit or Contribution kind decided along the way goes back into the spec issue.
- [ ] Whether the part can be given while capturing, and whether the Idea list shows something about it.
- [ ] One Contribution kind per change (`<part>-added`, `<part>-edited`, …). A change that alters nothing records nothing.
- [ ] Whether a removal deletes the row. If so, as with a Link, no id is left to point at: the Contributions keep what a reader needs, such as `linkRelationship`, in place of the nullable `<part>Id`.

## `common/src` and `backend`

- [ ] **Migration**: generate it with `pnpm --filter @alexandria/backend db:generate --name <part>s`. If existing Contributions already hold the part (as captured Assumptions did), append a data migration by hand that moves them into the new table and rewrites their kind. A migration over existing rows follows `docs/agents/migrations.md`.
- [ ] **Reading**: `read<Part>sByIdea` reads the part of many Ideas in one query and is called in `readPartsByIdea`. Each write goes through `changeIdea`.
- [ ] **Error mapping**: `<part>-not-found.error.ts` is exported from `src/ideas/index.ts` and mapped to a 404 in `src/app/register-problem-details.ts`.
- [ ] **MCP tools**: each is exported from `src/ideas/index.ts`, registered in `src/mcp/build-mcp-server.ts`, added to the tool list in `src/mcp/build-mcp-server.spec.ts`, and its other arguments to `ARGUMENTS_BESIDE_THE_IDEA` in `src/ideas/testing/arguments-beside-the-idea.ts`.
- [ ] **Specs**: the flow over HTTP covers the length limits, a stale write, an unknown part and a part of another Idea. The new Contribution field gets a default in `build-contribution.ts`, in `backend/src/ideas/testing/` and `frontend/src/app/shared/testing/`.

## `frontend/src/app`

- [ ] **The row** in `ideas/components/idea-detail/`: its name in `shared/models/idea-row.ts`, its summary in `idea-row-summary.pipe.ts`, the "new" mark for changes by Agents in `list-changed-rows.ts`, and its rule in `listRowsToOpen` if it should start open when something needs the person. A button for a missing requirement opens row and form in `openRequirement`.
- [ ] **The panel**: `idea-detail` saves and offers Undo where the backend has the opposite action. Its forms follow [Forms](../../../CODING_STANDARDS.md#forms). Its `readOnly` input hides every control on a merged original. A label map is a constant in the component that shows it, or goes in `common/` if the backend or a second component needs it.
- [ ] **The History**: each new Contribution kind gets a sentence in `contribution-summary.pipe.ts`, a short line in `contribution-line.pipe.ts`, and in `contribution-details.pipe.ts` what the opened change says beyond that line, or nothing.
- [ ] **Capture**, if it takes the part: also the field in `common/src/capture-idea-draft-schema.ts`.
