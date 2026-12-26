# A Contribution kind without a part

A kind that records something on the Idea itself, with no table or field behind it, like a Note, needs only the kind and a write. Copy Notes (#65); their files are:

- `common/src`: `note-text-schema.ts`, `note-text-max-length.ts`, `add-note-body-schema.ts`, `add-note-schema.ts`, and the kind in `contribution-kind-schema.ts`.
- `backend/src/ideas`: the write in `create-ideas.ts` and `models/ideas.ts` through `changeIdea`, the route in `routes/ideas.routes.ts`, `tools/add-note.tool.ts` with the MCP registration a [part's tool](part.md#backend) gets, the `testing/add-note-over-http.ts` helper, and the flow in `notes.spec.ts`.
- `frontend/src/app/ideas`: the method in `../shared/services/ideas.service.ts`, the form in `components/idea-notes/` with its rule in `validation/validate-note-text.ts`, and the sentence in `pipes/contribution-summary.pipe.ts`. Every other kind stands in the History, which also needs its short line in `pipes/contribution-line.pipe.ts` and what it says beyond that in `pipes/contribution-details.pipe.ts`; Notes are content of the Idea and are left out there.
- `e2e/notes.spec.ts`.
