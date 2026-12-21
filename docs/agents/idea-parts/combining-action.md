# An action that combines or freezes Ideas

The Merge (#321) creates a new Idea from several and freezes the originals, so that they can only be deleted. On top of the [action's files](action.md):

- `common/src`: a schema that takes each Idea with its version (`merge-ideas-schema.ts`), and the rule for which Ideas qualify (`is-mergeable-idea.ts`), which the backend and the Idea list share, and the check for a frozen original (`is-merged-original.ts`).
- `backend/src/ideas/create-ideas.ts`: `findWritableIdeaRow` refuses a frozen Idea for every write through `changeIdea`. A write that reaches the Idea from elsewhere needs the check too: a Link from another Idea (`addLink`, `removeLink`), the deletion of a linked Idea, and a feature that records something to change the Idea later (`refuseUnchangeable`, or `refuseUnmergeable` for a later Merge). A Merge Proposal applies the Merge through `applyApprovedMerge`, which shares `combineIdeas` with the direct one.
- `backend/src/ideas/models/idea-listeners.ts`: a listener for features that react, as `afterMerge` turns open Proposals stale.
- `backend/src/ideas/merge.spec.ts` and `tools/merged-idea.tool.spec.ts`: every write over HTTP and every MCP tool is refused and changes nothing.
- `backend/src/village/plan-village.ts`: a frozen original has no Building (`isMergedOriginal`), so the Merge frees its Plot, which goes only to a new arrival, such as the new Idea. `routes/village.routes.spec.ts` checks the Merge, the deletion of the new Idea and that the other Buildings and Neighbourhoods stay in place (#237).
- `frontend/src/app/ideas`: the selection in `components/idea-list/` and `components/idea-card/`, the form in `components/merge-ideas/`, and no control that the backend would refuse, also on the Ideas linked to a frozen one (`components/idea-links/`). `components/idea-detail/` shows a frozen Idea read-only (`isMergedOriginal`), and `e2e/merged-originals.spec.ts` checks that only Delete is left.
