# A single field instead of a list

A field the Idea holds one of, like Scale or First Step, needs no table, path schema or not-found error. Copy the First Step (#59) instead; `git grep -ilE 'first[-_ ]?step' -- common backend frontend e2e` finds every place it touches. The column needs a migration, and the MCP registration and the row on the Idea's page are those of a [part](part.md).

Easily missed:

- **The list for agents**: if they need the field to pick an Idea, it also goes in `common/src/list-ideas-output-schema.ts`, the `list_ideas` description and `backend/src/ideas/testing/build-listed-idea.ts`.
- **Capture**: if it takes the field, it goes in `common/src/capture-idea-schema.ts`, which three adapters parse: the `save_idea` tool, `POST /api/ideas` and `frontend/src/app/capture/components/capture-idea/`. Give each a test, as Scale did (#161): a case in `backend/src/ideas/tools/save-idea.tool.spec.ts`, a `POST /api/ideas` case in the field's flow spec, and an e2e case in `e2e/capture-idea.spec.ts`.
- **A gate**: if the field gates a stage, it also goes in `common/src/stage-requirement-schema.ts`, the stage that asks for it in `common/src/list-stage-requirements.ts`, `backend/src/ideas/models/gate-facts.ts`, its check in `GATES` in `backend/src/ideas/list-missing-requirements.ts` and, in `frontend/src/app/ideas`, `MET_REQUIREMENT_LABELS` in `components/idea-stage/idea-stage.component.ts`, `services/name-missing-requirement.ts` and its form in `components/needs-you-missing/`, which the card on the start page shows. Its button there leads to the field's form through `openRequirement` in `components/idea-detail/`.
