# Changes to what an Idea holds or does

Walk the two points under [Before you start](#before-you-start), then read the one file that fits the change. It names the prior art to copy, file by file. A change that covers several cases needs each of their files.

| The change                                                                            | Read                                                                                          |
| ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| A part: something an Idea holds a list of, like Questions or Assumptions              | [part.md](idea-parts/part.md)                                                                 |
| A single field, like Scale or First Step                                              | [single-field.md](idea-parts/single-field.md)                                                 |
| A Contribution kind with no table or field behind it, like a Note                     | [contribution-kind.md](idea-parts/contribution-kind.md)                                       |
| A field every Contribution carries, like its agent name                               | [contribution-field.md](idea-parts/contribution-field.md)                                     |
| An action that changes the state of an Idea, like Shelve and Revive                   | [action.md](idea-parts/action.md)                                                             |
| An action that combines or freezes Ideas, like the Merge                              | [action.md](idea-parts/action.md), then [combining-action.md](idea-parts/combining-action.md) |
| An action that adds a Lifecycle stage, like Graduate                                  | [action.md](idea-parts/action.md), then [stage-action.md](idea-parts/stage-action.md)         |
| A feature with records of its own that concern Ideas and outlive them, like Proposals | [feature.md](idea-parts/feature.md)                                                           |

## Before you start

- [ ] Every domain term the spec and your design use is in `GLOSSARY.md`, also one that only code or agents see, such as a contract field. Propose a missing term to the maintainer and add the agreed one before writing the contracts: from there it spreads to the database, the MCP tools and the UI.
- [ ] How a person removes or undoes the part, and whether agents may. If the spec doesn't say, ask before building. A removal is a DELETE route that takes the version as `?version=` (`versionQuerySchema`), like `unlinkProblem` and `reopenQuestion`. Agents get no delete tools, so a removal gets a route and no MCP tool, like clearing the First Step, unless the spec asks for one, as it did for `remove_link`.
