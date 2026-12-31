# A feature beside Ideas

A feature with records of its own that concern Ideas and outlive them, like Proposals, gets its own backend feature folder instead of a place in `ideas`. Copy Proposals (#323). It builds on `ideas`, and `ideas` learns of it only through the seams below:

- **Reacting to a change of an Idea**: `ideas.subscribe` in `backend/src/ideas/create-ideas.ts` calls the feature's listeners inside the change's transaction (`turnStale` in `backend/src/proposals/create-proposals.ts`). A new kind of change to react to is a new listener in `models/idea-listeners.ts`, as `afterBecomingUnmergeable` is for a Graduated or retyped Idea. A page that shows the feature's records reads them again after such a change (`refreshAfterSave` in `idea-detail.component.ts`).
- **Changing an Idea**: an operation on the `Ideas` interface, such as `applyApprovedRewrite` or `applyApprovedMerge`, so the rules and the Contribution stay in `ideas`. The feature calls it inside its own transaction.
- **A trace in the Contributions**: a copy of what a reader needs, such as `decidedProposal` with one schema per kind, because `ideas` can't reference the feature's table.
- **Showing it on `get_idea`**: `backend/src/ideas/tools/get-idea.tool.ts` takes the feature as an `import type`. The output schema extends `ideaSchema` in a file of its own (`idea-with-open-proposals-schema.ts`).
- **Deleting an Idea**: the spec says whether the records go with it. Proposals stay: `idea_id` is set to null on delete, and `beforeDeletion` copies the Title.
- **Keeping files**: what no transaction can undo, such as deleting files, waits for `afterDeletion`, which is called once the deletion is committed (`deleteUnusedFiles` in `backend/src/village/create-building-sets.ts`).
- **Concerning several Ideas**: a table with one row per Idea, such as `proposal-originals.table.ts` for a Merge Proposal (#325), which keeps the Titles of deleted Ideas the same way. The record is a union of one schema per kind (`proposal-schema.ts`).

Easily missed, besides what copying `backend/src/proposals` and its frontend shows:

- **Wiring**: `backend/src/app/build-app.ts`, `register-problem-details.ts` beside it, and `build-mcp-server.ts`, its spec and `routes/mcp.routes.ts` in `backend/src/mcp/`. A tool that takes an `ideaId` goes into `ARGUMENTS_BESIDE_THE_IDEA` in `backend/src/ideas/testing/arguments-beside-the-idea.ts`.
- **Where a person decides**: on the Idea's page (`components/idea-proposals/` in `frontend/src/app/ideas`) and on the start page (`components/needs-you-card/`). The list of every open Proposal is a feature of its own in the main navigation, `frontend/src/app/proposals`. It has no forms: each entry leads to the place of its decision. The Idea list marks the Ideas with an open Proposal in their row.
- **Shared code**: what a page outside `ideas` needs too lives in `frontend/src/app/shared`, such as `services/proposals.service.ts`.
- **e2e**: records that only an agent can create are seeded over MCP with `connect-agent.ts`, as `propose-core-statement.ts` does.
