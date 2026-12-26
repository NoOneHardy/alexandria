# Adding a part of an Idea

A **part** is something an Idea holds a list of, with its own id and Contributions: Questions and Assumptions are the prior art. Copy the Assumptions feature (#58) file by file, and walk this checklist so nothing is left out. `<part>` stands for the part's name in kebab-case, such as `assumption`.

## `common/src`

- [ ] `<part>-schema.ts`: the part as the API returns it, with its id.
- [ ] One schema per text field (`<part>-text-schema.ts`), with its length limit in its own `<part>-text-max-length.ts`. The spec sets the limits.
- [ ] One `<verb>-<part>-body-schema.ts` per write, each with `version`, and a `<verb>-<part>-schema.ts` that extends `ideaIdSchema` (and the path schema) for the MCP tool and the model.
- [ ] `idea-and-<part>-path-schema.ts` for the routes that address one part.
- [ ] `idea-schema.ts`: the Idea carries the array.
- [ ] `capture-idea-schema.ts`, if the part can be given while capturing.
- [ ] `contribution-kind-schema.ts`: one kind per change (`<part>-added`, `<part>-edited`, …). A change that alters nothing records nothing.
- [ ] `contribution-schema.ts`: a nullable `<part>Id`. A part whose row is deleted on removal, like a Link, leaves no id to point at: its Contributions keep what a reader needs instead, such as `linkRelationship`.

## `backend`

- [ ] `src/ideas/tables/<part>s.table.ts`, with `idea_id` cascading on delete.
- [ ] `src/ideas/tables/contributions.table.ts`: a `<part>_id` column referencing the new table, or the column that replaces it for a part whose row is deleted.
- [ ] Generate the migration with `pnpm --filter @alexandria/backend db:generate --name <part>s`. If existing Contributions already hold the part (as captured Assumptions did), append a data migration to the generated file that moves them into the new table and rewrites their kind. A migration over existing rows follows `docs/agents/migrations.md`.
- [ ] `src/ideas/create-ideas.ts`: find, insert and update helpers; a `read<Part>sByIdea` that reads the part of many Ideas in one query, called in `readPartsByIdea`, and the part in `models/idea-parts.ts`; the id in `recordContributions`; each write through `changeIdea`.
- [ ] `src/ideas/models/ideas.ts`: the operations, with `@throws` for each domain error.
- [ ] `src/ideas/errors/<part>-not-found.error.ts`, exported from `src/ideas/index.ts` and mapped to a 404 in `src/app/register-problem-details.ts`.
- [ ] `src/ideas/routes/ideas.routes.ts`: one route per write.
- [ ] `src/ideas/tools/<verb>-<part>.tool.ts` per write, each with a spec, exported from `src/ideas/index.ts`, registered in `src/mcp/build-mcp-server.ts`, its name added to the tool list in `src/mcp/build-mcp-server.spec.ts`, and its other arguments to `ARGUMENTS_BESIDE_THE_IDEA` in `src/ideas/testing/arguments-beside-the-idea.ts`.
- [ ] `src/ideas/testing/`: an `<verb>-<part>-over-http.ts` helper, a `save-idea-…-over-mcp.ts` helper if capture takes the part, and the test values, named after their role.
- [ ] `src/ideas/<part>s.spec.ts`: the flow over HTTP, including the length limits, a stale write, an unknown part and a part of another Idea.
- [ ] `src/ideas/testing/build-contribution.ts`: a default for the new `<part>Id`, or the field that replaces it, so the specs that compare whole Contributions keep passing.

## `frontend/src/app/ideas`

- [ ] `../shared/services/ideas.service.ts` and its spec: one method per write.
- [ ] `components/idea-<part>s/`: the panel, wired into `components/idea-detail/` inside an `alx-summary-row`, with its one-line summary in `pipes/idea-row-summary.pipe.ts`, the "new" mark for changes by Agents in `services/list-changed-rows.ts`, its name in `models/idea-row.ts`, which the keys of its forms start with (`buildRowKey`), and, if the row should start open when something needs the person, its rule in `listRowsToOpen` in `idea-detail`. Each entry with its menu is a component of its own, like `components/idea-question/`. A text is written in an `alx-idea-draft-form`, opened by a button with `alxFormOpener`; a button for a missing requirement opens row and form in `openRequirement`; `idea-detail` saves it and offers Undo where the backend has the opposite action. Its forms follow [Forms](../../../CODING_STANDARDS.md#forms): each write reaches the panel as a save function input, not an output. Its `readOnly` input hides every control on a merged original. For a list of records with a page of their own, which the Idea only links, copy `components/idea-problems/`.
- [ ] `validation/validate-<part>-text.ts` and its spec: the field's `common/` schema applied with `validateText`, with its messages.
- [ ] `components/idea-list/`, if the list shows something about the part.
- [ ] In `../capture/`: `components/capture-idea/` and `validation/capture-idea-form-schema.ts`, if capture takes the part, with the field in `common/src/capture-idea-draft-schema.ts`.
- [ ] `pipes/` for anything the templates derive. A label map is a constant in the component that shows it, or goes in `common/` if the backend or a second component needs it.
- [ ] `pipes/contribution-summary.pipe.ts` and its spec: a sentence for each new Contribution kind, and in `pipes/contribution-line.pipe.ts` and its spec the short line that the History shows for it. `pipes/contribution-details.pipe.ts` and its spec: what the opened change says beyond that line, or nothing.

## `e2e`

- [ ] `e2e/<part>s.spec.ts`: the flow a person goes through in the browser.

## Docs

- [ ] The spec issue, if a Contribution kind or limit was decided along the way.
