# A single field instead of a list

A field the Idea holds one of, like Scale or First Step, needs no table, path schema or not-found error. Copy the First Step (#59) instead; its files are:

- `common/src`: `first-step-schema.ts`, `first-step-max-length.ts`, `set-first-step-body-schema.ts`, `set-first-step-schema.ts`, `clear-first-step-schema.ts`, the field in `idea-schema.ts` and its kinds in `contribution-kind-schema.ts`. If agents need the field to pick an Idea from the list, it also goes in `list-ideas-output-schema.ts`, the `list_ideas` description and `backend/src/ideas/testing/build-listed-idea.ts`.
- `backend/src/ideas`: the column in `tables/ideas.table.ts` and a migration, the writes in `create-ideas.ts` and `models/ideas.ts`, the routes in `routes/ideas.routes.ts`, `tools/set-first-step.tool.ts`, and the `testing/set-first-step-over-http.ts` and `testing/clear-first-step-over-http.ts` helpers. The flow spec is `first-step.spec.ts`.
- `frontend/src/app/ideas`: the methods in `../shared/services/ideas.service.ts`, the panel in `components/idea-first-step/`, wired into `components/idea-detail/` inside an `alx-summary-row` (see the panel in [part.md](part.md)), and its rule in `validation/validate-first-step.ts`.
- `e2e/ready-idea.spec.ts`.

If capture takes the field, it goes in `common/src/capture-idea-schema.ts`, which three adapters parse: the `save_idea` tool, `POST /api/ideas` and `frontend/src/app/capture/components/capture-idea/`. Give each a test, as Scale did (#161): a case in `backend/src/ideas/tools/save-idea.tool.spec.ts`, a `POST /api/ideas` case in the field's flow spec, and an e2e case in `e2e/capture-idea.spec.ts`. A single field needs no `save-idea-…-over-mcp.ts` helper.

If the field gates a stage, it also goes in `common/src/stage-requirement-schema.ts`, the stage that asks for it in `common/src/list-stage-requirements.ts`, `backend/src/ideas/models/gate-facts.ts`, its check in `GATES` in `backend/src/ideas/list-missing-requirements.ts` and, in `frontend/src/app/ideas`, `MET_REQUIREMENT_LABELS` in `components/idea-stage/idea-stage.component.ts`, `services/name-missing-requirement.ts` and its form in `components/needs-you-missing/`, which the card on the start page shows. Its button there leads to the field's form through `openRequirement` in `components/idea-detail/`.
