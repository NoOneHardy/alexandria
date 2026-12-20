# Adding a part of an Idea

A **part** is something an Idea holds a list of, with its own id and Contributions: Questions and Assumptions are the prior art. Copy the Assumptions feature (#58) file by file, and walk this checklist so nothing is left out. `<part>` stands for the part's name in kebab-case, such as `assumption`.

## Before you start

- [ ] Every domain term the spec and your design use is in `GLOSSARY.md`, also one that only code or agents see, such as a contract field. Propose a missing term to the maintainer and add the agreed one before writing the contracts: from there it spreads to the database, the MCP tools and the UI.
- [ ] How a person removes or undoes the part, and whether agents may. If the spec doesn't say, ask before building. A removal is a DELETE route that takes the version as `?version=` (`versionQuerySchema`), like `unlinkProblem` and `reopenQuestion`. Agents get no delete tools, so a removal gets a route and no MCP tool, like clearing the First Step, unless the spec asks for one, as it did for `remove_link`.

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
- [ ] `src/ideas/create-ideas.ts`: find, insert and update helpers; the part in `assembleIdea`; the id in `recordContributions`; each write through `changeIdea`.
- [ ] `src/ideas/models/ideas.ts`: the operations, with `@throws` for each domain error.
- [ ] `src/ideas/errors/<part>-not-found.error.ts`, exported from `src/ideas/index.ts` and mapped to a 404 in `src/app/register-problem-details.ts`.
- [ ] `src/ideas/routes/ideas.routes.ts`: one route per write.
- [ ] `src/ideas/tools/<verb>-<part>.tool.ts` per write, each with a spec, exported from `src/ideas/index.ts`, registered in `src/mcp/build-mcp-server.ts`, its name added to the tool list in `src/mcp/build-mcp-server.spec.ts`, and its other arguments to `ARGUMENTS_BESIDE_THE_IDEA` in `src/ideas/testing/arguments-beside-the-idea.ts`.
- [ ] `src/ideas/testing/`: an `<verb>-<part>-over-http.ts` helper, a `save-idea-…-over-mcp.ts` helper if capture takes the part, and the test values, named after their role.
- [ ] `src/ideas/<part>s.spec.ts`: the flow over HTTP, including the length limits, a stale write, an unknown part and a part of another Idea.
- [ ] `src/ideas/testing/build-contribution.ts`: a default for the new `<part>Id`, or the field that replaces it, so the specs that compare whole Contributions keep passing.

## `frontend/src/app/ideas`

- [ ] `services/ideas.service.ts` and its spec: one method per write.
- [ ] `components/idea-<part>s/`: the panel, wired into `components/idea-detail/`. Its forms follow [Forms](../../CODING_STANDARDS.md#forms): each write reaches the panel as a save function input, not an output. Its `readOnly` input hides every control on a merged original, where `idea-detail` leaves out an empty panel.
- [ ] `validation/validate-<part>-text.ts` and its spec: the field's `common/` schema applied with `validateText`, with its messages.
- [ ] `components/idea-list/`, if the list shows something about the part.
- [ ] `components/capture-idea/` and `validation/capture-idea-form-schema.ts`, if capture takes the part.
- [ ] `pipes/` for anything the templates derive. A label map is a constant in the component that shows it, or goes in `common/` if the backend or a second component needs it.
- [ ] `pipes/contribution-summary.pipe.ts` and its spec: a sentence for each new Contribution kind.

## `e2e`

- [ ] `e2e/<part>s.spec.ts`: the flow a person goes through in the browser.

## Docs

- [ ] The spec issue, if a Contribution kind or limit was decided along the way.

## A single field instead of a list

A field the Idea holds one of, like Scale or First Step, needs no table, path schema or not-found error. Copy the First Step (#59) instead; its files are:

- `common/src`: `first-step-schema.ts`, `first-step-max-length.ts`, `set-first-step-body-schema.ts`, `set-first-step-schema.ts`, `clear-first-step-schema.ts`, the field in `idea-schema.ts` and its kinds in `contribution-kind-schema.ts`.
- `backend/src/ideas`: the column in `tables/ideas.table.ts` and a migration, the writes in `create-ideas.ts` and `models/ideas.ts`, the routes in `routes/ideas.routes.ts`, `tools/set-first-step.tool.ts`, and the `testing/set-first-step-over-http.ts` and `testing/clear-first-step-over-http.ts` helpers. The flow spec is `first-step.spec.ts`.
- `frontend/src/app/ideas`: the methods in `services/ideas.service.ts`, the form in `components/idea-detail/` and its rule in `validation/validate-first-step.ts`.
- `e2e/ready-idea.spec.ts`.

If capture takes the field, it goes in `common/src/capture-idea-schema.ts`, which three adapters parse: the `save_idea` tool, `POST /api/ideas` and `components/capture-idea/`. Give each a test, as Scale did (#161): a case in `backend/src/ideas/tools/save-idea.tool.spec.ts`, a `POST /api/ideas` case in the field's flow spec, and an e2e case in `e2e/capture-idea.spec.ts`. A single field needs no `save-idea-…-over-mcp.ts` helper.

If the field gates a stage, it also goes in `common/src/stage-requirement-schema.ts`, `backend/src/ideas/models/gate-facts.ts`, `backend/src/ideas/list-missing-requirements.ts` and `STAGE_REQUIREMENT_LABELS` in `frontend/src/app/ideas/components/idea-detail/idea-detail.component.ts`.

## A Contribution kind without a part

A kind that records something on the Idea itself, with no table or field behind it, like a Note, needs only the kind and a write. Copy Notes (#65); their files are:

- `common/src`: `note-text-schema.ts`, `note-text-max-length.ts`, `add-note-body-schema.ts`, `add-note-schema.ts`, and the kind in `contribution-kind-schema.ts`.
- `backend/src/ideas`: the write in `create-ideas.ts` and `models/ideas.ts` through `changeIdea`, the route in `routes/ideas.routes.ts`, `tools/add-note.tool.ts` with the MCP registration above, the `testing/add-note-over-http.ts` helper, and the flow in `notes.spec.ts`.
- `frontend/src/app/ideas`: the method in `services/ideas.service.ts`, the form in `components/idea-contributions/` with its rule in `validation/validate-note-text.ts`, and the sentence in `pipes/contribution-summary.pipe.ts`.
- `e2e/notes.spec.ts`.

## A field on every Contribution

A field every Contribution carries, like its time and agent name (#65), goes in `common/src/contribution-schema.ts`, `backend/src/ideas/tables/contributions.table.ts` with a migration, and `recordContributions` and `findContributions` in `backend/src/ideas/create-ideas.ts`. The specs that compare whole Contributions take a default for it from `build-contribution.ts` in `backend/src/ideas/testing/` and `frontend/src/app/ideas/testing/`; the fixtures in `frontend/src/app/ideas/services/ideas.service.spec.ts` spell it out.

## An action instead of a part

An action changes the state of an Idea rather than adding to it, like Shelve and Revive. Copy Shelve and Revive (#60); their files are:

- `common/src`: one `<verb>-idea-schema.ts` per action, extending `ideaIdSchema` with `versionBodySchema.shape`. Put any new field or value in `idea-schema.ts` or the enum it belongs to (`idea-stage-schema.ts` took `shelved`).
- `backend/src/ideas`: a column in `tables/ideas.table.ts` and a migration, if the action has to remember something; the operation in `models/ideas.ts` and `create-ideas.ts` through `changeIdea`, with `assembleIdea` and every other operation checked against the new state; one route per action in `routes/ideas.routes.ts`; a `testing/<verb>-idea-over-http.ts` helper; the flow in the spec that owns it (`stage-moves.spec.ts` for stages).
- `backend/src/ideas/tools/<verb>.tool.ts` and its spec. Name the tool `<verb>_idea`. Export it from `src/ideas/index.ts`, register it in `src/mcp/build-mcp-server.ts` and add its name to the list in `src/mcp/build-mcp-server.spec.ts`. Mention the action in the descriptions of the tools it affects (`move-stage.tool.ts` names `revive_idea`).
- A refusal gets a typed error in `backend/src/ideas/errors/`, exported from `src/ideas/index.ts` and mapped in `src/app/register-problem-details.ts`.
- `frontend/src/app/ideas`: one method per action in `services/ideas.service.ts` and its spec; the button in `components/idea-detail/`; the new state in `components/idea-card/` and `components/idea-list/`, and its label in `pipes/stage-label.pipe.ts` or the matching label map.
- `e2e`: the flow in `e2e/<verb>-idea.spec.ts`, and a scan in `e2e/accessibility.spec.ts` for every new screen state.
- Existing texts the action makes untrue: read every text that gives a cause or tells the reader what to do about something the action changes, and correct those that no longer hold. They are in `errors/` and `tools/` of every feature in `backend/src`, and in `validation/` and the component templates of every feature in `frontend/src/app`. After the Merge, "unlink them first" in `problem-still-linked.error.ts` was wrong for a merged Idea, which can only be deleted.

### An action that combines or freezes Ideas

The Merge (#321) creates a new Idea from several and freezes the originals, so that they can only be deleted. On top of the action's files above:

- `common/src`: a schema that takes each Idea with its version (`merge-ideas-schema.ts`), and the rule for which Ideas qualify (`is-mergeable-idea.ts`), which the backend and the Idea list share.
- `backend/src/ideas/create-ideas.ts`: `findWritableIdeaRow` refuses a frozen Idea for every write through `changeIdea`. A write that reaches the Idea from elsewhere needs the check too: a Link from another Idea (`addLink`, `removeLink`), the deletion of a linked Idea, and a feature that records something to change the Idea later (`refuseUnchangeable`).
- `backend/src/ideas/models/idea-listeners.ts`: a listener for features that react, as `afterMerge` turns open Proposals stale.
- `backend/src/ideas/merge.spec.ts` and `tools/merged-idea.tool.spec.ts`: every write over HTTP and every MCP tool is refused and changes nothing.
- `frontend/src/app/ideas`: the selection in `components/idea-list/` and `components/idea-card/`, the form in `components/merge-ideas/`, and no control that the backend would refuse, also on the Ideas linked to a frozen one (`components/idea-links/`). `components/idea-detail/` shows a frozen Idea read-only (`isMergedOriginal`), and `e2e/merged-originals.spec.ts` checks that only Delete is left.

### An action that adds a Lifecycle stage

Graduate (#62) moves an Idea to a new last stage. On top of the action's files above:

- `common/src/lifecycle-stage-schema.ts` takes the stage, not `idea-stage-schema.ts`, which adds only `shelved`. If only the action reaches the stage, exclude it in `move-stage-body-schema.ts`. If no stage action applies there any more, exclude it in `is-movable-stage.ts`.
- `backend/src/ideas/list-missing-requirements.ts`: the stage's own gates in `GATES` (`[]` if it has none).
- `backend/src/ideas/create-ideas.ts`: every other write refuses or allows the stage. Graduated refuses shelve and set-idea-type with `IdeaGraduatedError`.
- `common/src/stage-labels.ts`: the label.
- `e2e/capture-idea.spec.ts` asserts "Stage 1 of N": raise N.

## A feature beside Ideas

A feature with records of its own that concern Ideas and outlive them, like Proposals, gets its own backend feature folder instead of a place in `ideas`. Copy Proposals (#323). It builds on `ideas`, and `ideas` learns of it only through the seams below:

- **Reacting to a change of an Idea**: `ideas.subscribe` in `backend/src/ideas/create-ideas.ts` calls the feature's listeners inside the change's transaction (`turnStale` in `backend/src/proposals/create-proposals.ts`). A new kind of change to react to is a new listener in `models/idea-listeners.ts`.
- **Changing an Idea**: an operation on the `Ideas` interface, such as `applyApprovedRewrite`, so the rules and the Contribution stay in `ideas`. The feature calls it inside its own transaction.
- **A trace in the Contributions**: a copy of what a reader needs, such as `decidedProposal`, because `ideas` can't reference the feature's table.
- **Showing it on `get_idea`**: `backend/src/ideas/tools/get-idea.tool.ts` takes the feature as an `import type`. The output schema extends `ideaSchema` in a file of its own (`idea-with-open-proposals-schema.ts`).
- **Deleting an Idea**: the spec says whether the records go with it. Proposals stay: `idea_id` is set to null on delete, and `beforeDeletion` copies the Title.

Its files are:

- `common/src`: the record (`proposal-schema.ts`), its kind and state, and the body and query schemas of each route and tool.
- `backend/src/proposals`: `create-proposals.ts`, `models/`, `errors/`, `routes/`, `tables/`, `tools/` and `testing/`, with the public interface in `index.ts` and the flow in `proposals.spec.ts`.
- Wiring: `backend/src/app/build-app.ts`, `register-problem-details.ts` beside it, and `build-mcp-server.ts`, its spec and `routes/mcp.routes.ts` in `backend/src/mcp/`. A tool that takes an `ideaId` goes into `ARGUMENTS_BESIDE_THE_IDEA` in `backend/src/ideas/testing/arguments-beside-the-idea.ts`.
- `frontend/src/app/ideas`: `services/proposals.service.ts`, the panel in `components/idea-proposals/`, and the load in `components/idea-detail/`. A page of its own outside `ideas` can't import from there, so what both need moves to `shared/` first.
- `e2e`: `proposals.spec.ts`. Records that only an agent can create are seeded over MCP with `connect-agent.ts`, as `propose-core-statement.ts` does.
