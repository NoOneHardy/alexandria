# A Contribution kind without a part

A kind that records something on the Idea itself, with no table or field behind it, like a Note, needs only the kind and a write through `changeIdea`. Copy Notes (#65): `git grep -ilE 'add[-_]?note|note[-_]?text|idea-notes' -- common backend frontend e2e` finds the places they touch, apart from the kind itself in `common/src/contribution-kind-schema.ts`.

- The tool gets the MCP registration a [part's tool](part.md#commonsrc-and-backend) gets.
- Every kind but a Note stands in the History, so besides its sentence in `pipes/contribution-summary.pipe.ts` it needs a short line in `pipes/contribution-line.pipe.ts` and what it says beyond that in `pipes/contribution-details.pipe.ts`. Notes are content of the Idea and are left out there, so copying them misses this.
