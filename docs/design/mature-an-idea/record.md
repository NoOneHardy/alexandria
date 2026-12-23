# Record: Mature an Idea

The approved goals are in [brief.md](brief.md), the design is in [prototype.html](prototype.html), and the rules every screen shares are in [DESIGN.md](../../../DESIGN.md).

## Why this one won

Three prototypes with the same content were compared:

- **A, the brief that writes itself:** groups, list and Idea side by side. An Idea read as its future Hand-off Brief, with blanks where something was missing.
- **B, what gets built (chosen):** the start page puts the next decision on top, where it can be handled right away. A drawing shows the Building now and what it becomes next.
- **C, the staircase:** one dense table with a column for each requirement.

The user's words: "I love option B. Design B is perfect." Nothing was borrowed from A or C.

The redesign started from two moments in the running app: scrolling past the whole Lifecycle to reach the Other-type Ideas, and scrolling to the end of a long history on an Idea's page.

## Decisions along the way

- **Start page:** it leads with what needs the person. The Village keeps its place in the navigation but is no longer the start page.
- **History:** Notes are content on the Idea. The change log opens in its own panel, so it never lengthens the page.
- **Refuted Assumptions:** they put an Idea into "Needs you" for 14 days, counted from the latest `assumption-state-changed` Contribution that set a still Refuted Assumption to Refuted. After that the Idea's page only mentions it in a line. A Contribution without a date counts as older than 14 days.
- **Merges:** a Merge Proposal is one decision, so "Needs you" shows it as one entry that names all its Ideas.
- **Order of "Needs you":** it is fixed when the page is opened, so that working through the list never jumps back.
- **Messages:** a message and its Undo close when the Idea is left, so Undo never changes an Idea out of view. Only "deleted" stays on the page that follows.
- **Undo:** it is offered only where the backend has the opposite action. A decided Proposal can't be reopened; after approving, "Restore old text" rewrites the Core Statement back.

## States

| State                | When it occurs                                           | What it shows                                                                   |
| -------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Loading              | The Ideas or an Idea are being fetched                   | Grey placeholders in the shape of the page                                      |
| Not loaded           | The backend can't be reached                             | One message and "Try again"                                                     |
| Partly loaded        | Only the Proposals fail                                  | A message above the card; Ideas with a Proposal are not marked                  |
| First use            | No Ideas yet                                             | "Capture your first Idea" with the Building that will grow                      |
| Nothing needs you    | No Idea has an open reason                               | A message; the groups stay below                                                |
| No result            | Search or filters match nothing                          | A message and "Clear search and filters"                                        |
| Saving               | A change takes long                                      | The button says so ("Saving …") and can't trigger a second change               |
| Not saved            | A change fails                                           | The reason where the change was started; typed text stays and can be sent again |
| Changed by an agent  | The Idea changed since it was opened                     | What changed and "Load the new version"; typed text stays                       |
| Proposal overtaken   | Another change made the Proposal stale                   | An explanation; typed text can become the Core Statement                        |
| Saved, not refreshed | The change is saved, but the Idea can't be fetched again | A message and "Load again"                                                      |
| Logged out           | The session ended                                        | "Log in and save"; typed text stays                                             |
| Idea gone            | The Idea was deleted                                     | A message and the way back to the Ideas                                         |
| Merged original      | The Idea was merged into another                         | Read-only, with a link to the new Idea                                          |
| Very long text       | Long Titles, Notes and answers                           | Titles wrap; Notes and answers are shortened with "Show all"                    |

Missing permission can't occur: every Account may change everything, so only the logged-out state exists.

## Controls

| Control                                 | What it does                                                                                                                                                                        | When it fails or is undone                                                                                                       |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Card on the start page                  | Handles the next decision: answer, approve, edit, reject, move, graduate. When nothing needs the person but the next stage still lacks something, it names that and offers the form | The message appears in the card                                                                                                  |
| Next                                    | Shows the following Idea that needs the person                                                                                                                                      | A draft in the card is kept                                                                                                      |
| Groups                                  | Show one group with its count; during a search, the count of matches                                                                                                                | The search term stays                                                                                                            |
| Search and filters                      | Search every group; filters narrow every group. The card is hidden meanwhile                                                                                                        | "Clear search and filters"                                                                                                       |
| Requirement buttons beside the Building | Open the form for what is missing                                                                                                                                                   | See the forms                                                                                                                    |
| Move to the next stage                  | Moves the Idea; the Building grows                                                                                                                                                  | Undo moves it back                                                                                                               |
| Move back or shelve, Revive             | Changes the stage                                                                                                                                                                   | Undo                                                                                                                             |
| Graduate …                              | Asks for the link, then graduates                                                                                                                                                   | Final; an invalid link is explained at the field                                                                                 |
| Forms                                   | Open on request where the result will stand                                                                                                                                         | Escape keeps the draft; Cancel discards it and offers Undo                                                                       |
| Approve, Edit first, Reject …           | Decide a Proposal                                                                                                                                                                   | "Restore old text" after approving; rejecting is final and says so                                                               |
| Scale                                   | Chooses Small or Large, shown as the Buildings they lead to                                                                                                                         | No Undo the first time, because the backend can't clear a Scale                                                                  |
| History                                 | Opens the change log, 25 entries at a time, by everyone, the person or agents. Notes are not in it                                                                                  |                                                                                                                                  |
| Delete …                                | Asks first, then deletes                                                                                                                                                            | Final                                                                                                                            |
| Undo in the message, or Ctrl+Z          | Takes back the last change                                                                                                                                                          | Stays for 20 seconds, longer while it is focused, and closes when the Idea is left. It never lies on "Move to …" when it appears |

## Open findings

The closing review was followed by a third round of fixes. That round and the 14-day limit for Refuted Assumptions were only tested by their author.

**Still open, all Minor**

1. In lists, only the color of the Building shows the Idea Type. The type is also a filter, in the tooltip and in the name for screen readers.
2. Choosing the Scale for the first time offers no Undo, because the backend can't clear a Scale.
3. A very long German Title breaks without a hyphen, because the language of a Title isn't known.
4. On a 360 px wide phone, 7 of the 9 Ideas in "Needs you" fit on the first screen.

**Unverified:** a real screen reader, a real phone, text-only enlargement, and how smooth the motion is.

## For the implementer

This Prototype shows look and behavior; its code is throwaway. Delete `prototype.html` as the last step of the implementation, and keep the Brief and this record.

- The web list (`GET /api/ideas`) already returns every Idea with its requirements, Questions, Assumptions and Contributions, so nothing here needs a backend change.
- "New" compares the agents' Contributions with a last visit that is stored per browser.
- Implementation starts after the runs for Capture, Proposals with Merge, Problems and Graduating are done. `DESIGN.md` then replaces `docs/design.md`; technical rules that still apply move to `CODING_STANDARDS.md`.
