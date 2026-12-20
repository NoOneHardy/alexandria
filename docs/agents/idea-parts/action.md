# An action instead of a part

An action changes the state of an Idea rather than adding to it, like Shelve and Revive. Copy Shelve and Revive (#60); their files are:

- `common/src`: one `<verb>-idea-schema.ts` per action, extending `ideaIdSchema` with `versionBodySchema.shape`. Put any new field or value in `idea-schema.ts` or the enum it belongs to (`idea-stage-schema.ts` took `shelved`).
- `backend/src/ideas`: a column in `tables/ideas.table.ts` and a migration, if the action has to remember something; the operation in `models/ideas.ts` and `create-ideas.ts` through `changeIdea`, with `assembleIdea` and every other operation checked against the new state; one route per action in `routes/ideas.routes.ts`; a `testing/<verb>-idea-over-http.ts` helper; the flow in the spec that owns it (`stage-moves.spec.ts` for stages).
- `backend/src/ideas/tools/<verb>.tool.ts` and its spec. Name the tool `<verb>_idea`. Export it from `src/ideas/index.ts`, register it in `src/mcp/build-mcp-server.ts` and add its name to the list in `src/mcp/build-mcp-server.spec.ts`. Mention the action in the descriptions of the tools it affects (`move-stage.tool.ts` names `revive_idea`).
- A refusal gets a typed error in `backend/src/ideas/errors/`, exported from `src/ideas/index.ts` and mapped in `src/app/register-problem-details.ts`.
- `frontend/src/app/ideas`: one method per action in `services/ideas.service.ts` and its spec; the button in `components/idea-detail/`; the new state in `components/idea-card/` and `components/idea-list/`, and its label in `pipes/stage-label.pipe.ts` or the matching label map.
- `e2e`: the flow in `e2e/<verb>-idea.spec.ts`, and a scan in `e2e/accessibility.spec.ts` for every new screen state.
- Existing texts the action makes untrue: read every text that gives a cause or tells the reader what to do about something the action changes, and correct those that no longer hold. They are in `errors/` and `tools/` of every feature in `backend/src`, and in `validation/` and the component templates of every feature in `frontend/src/app`. After the Merge, "unlink them first" in `problem-still-linked.error.ts` was wrong for a merged Idea, which can only be deleted.
