# An action that adds a Lifecycle stage

Graduate (#62) moves an Idea to a new last stage. On top of the [action's files](action.md):

- `common/src/lifecycle-stage-schema.ts` takes the stage, not `idea-stage-schema.ts`, which adds only `shelved`. If only the action reaches the stage, exclude it in `move-stage-body-schema.ts`. If no stage action applies there any more, exclude it in `is-movable-stage.ts`.
- `backend/src/ideas/list-missing-requirements.ts`: the stage's own gates in `GATES` (`[]` if it has none).
- `backend/src/ideas/create-ideas.ts`: every other write refuses or allows the stage. Graduated refuses shelve and set-idea-type with `IdeaGraduatedError`.
- `common/src/stage-labels.ts`: the label.
- `e2e/capture-idea.spec.ts` asserts "Stage 1 of N": raise N.
