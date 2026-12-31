# An action instead of a part

An action changes the state of an Idea rather than adding to it, like Shelve and Revive. Copy those two (#60); `git grep -ilE 'shelve|revive' -- common backend frontend e2e` finds every place they touch. Name the tool `<verb>_idea`.

Easily missed:

- **Every other operation**: check `assembleIdea` and each operation in `backend/src/ideas/create-ideas.ts` against the new state. What the action has to remember needs a column in `tables/ideas.table.ts` and a migration.
- **MCP tools**: the tool is exported from `src/ideas/index.ts`, registered in `src/mcp/build-mcp-server.ts` and added to the list in `src/mcp/build-mcp-server.spec.ts`. The descriptions of the tools it affects mention it (`move-stage.tool.ts` names `revive_idea`).
- **Error mapping**: a refusal gets a typed error, exported from `src/ideas/index.ts` and mapped in `src/app/register-problem-details.ts`; `problem-details.spec.ts` beside it fails on an exported error left out.
- **Where the button goes**: in `components/idea-stage/`, or in `components/idea-detail/` if the action isn't about the stage. The save is in `components/idea-detail/`, or in `services/idea-actions.service.ts` if the card that leads the start page offers it too.
- **Where the state shows**: `components/idea-row/`, `components/idea-list/` and its label. Every new screen state gets a scan in `e2e/accessibility.spec.ts`.
- **Existing texts the action makes untrue**: read every text that gives a cause or tells the reader what to do about something the action changes, and correct those that no longer hold. They are in `errors/` and `tools/` of every feature in `backend/src`, and in `validation/` and the component templates of every feature in `frontend/src/app`. After the Merge, "unlink them first" in `problem-still-linked.error.ts` was wrong for a merged Idea, which can only be deleted.
