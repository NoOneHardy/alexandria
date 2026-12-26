# Record: Problems

The approved goals are in [brief.md](brief.md), the design is in [prototype.html](prototype.html), and the rules every screen shares are in [DESIGN.md](../../../DESIGN.md). It extends the designs of [Mature an Idea](../mature-an-idea/record.md), [Merge Ideas](../merge-ideas/record.md), [Graduate an Idea](../graduate-an-idea/record.md) and [Capture an Idea](../capture-an-idea/record.md).

## Why this one won

Three prototypes with the same content, look and forms were compared:

- **A, the street (chosen):** the list with the opened Problem beside it, whose Ideas stand as Buildings along a street.
- **B, how far each one is:** a table with a column for each stage, and a page per Problem with the same columns.
- **C, the neighbourhoods:** each Problem is a piece of ground with its Buildings on it, and opens in place.

The user's words: "I prefer Option A". Nothing was borrowed from B or C.

## Decisions along the way

- **Problems are added, never captured.** Capture stays the word for a new Idea.
- **Header:** "Capture" still opens the form for an Idea with one press. A menu on the button itself would have added a tap to every capture, so "Add a Problem" is behind the arrow beside it.
- **A new Problem in the capture form** was on trial and stays. It takes the place of the search and is saved together with the Idea. This changes the design of Capture an Idea, where new Problems were left to the Idea's page.
- **The Idea's page only links existing Problems.** The button "Add a new Problem" from the first run is gone.
- **Closing "Add a Problem" discards the text without a message**, like capturing. Every reviewer reported this as lost input. The user decided it for capturing and agreed to the same for Problems.
- **Deleting is prevented while Ideas are linked.** Unlinking and deleting in one step was considered and dropped, because it would leave Ideas without a Problem in stages that need one.
- **Unlinking stays on the Idea's page.** Unlinking an Idea's last Problem there still leaves the Idea in its stage, as today. Changing that would be an issue of its own.
- **Merged originals** don't count as Ideas of a Problem, but the page names them, because they keep it from being deleted.
- **Order:** alphabetical. Sorting by date was left out, because the backend doesn't send when a Problem was added.
- **Merging Problems** is a feature of its own and was left out.

## States

| State                               | When it occurs                                                                  | What it shows                                                                                       |
| ----------------------------------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Loading                             | The Problems are being fetched                                                  | Grey placeholders in the shape of the list and the opened Problem                                   |
| Not loaded                          | The backend can't be reached                                                    | One message and "Try again". Adding still works and says that similar Problems aren't shown         |
| First use                           | There are no Problems yet                                                       | What a Problem is, and "Add a Problem"                                                              |
| First Problem shown                 | The list is opened on the desktop                                               | The first Problem of the list. Acting on it opens it, so it stays even when it leaves the list      |
| No Ideas yet                        | No Idea is linked                                                               | "No Ideas yet" in the list, a dashed Brick on the street                                            |
| Only merged Ideas                   | Only merged originals are linked                                                | "Only merged Ideas", and a line that names them                                                     |
| No result                           | The search matches nothing                                                      | Similar Problems, "Add “…”" with the Title filled in, and "Clear search"                            |
| Matches outside the group           | Only Problems with Ideas match in "No Ideas yet"                                | The way to these matches instead of "Add “…”"                                                       |
| Every Problem has an Idea           | "No Ideas yet" is empty                                                         | A sentence and "Show all Problems"                                                                  |
| Similar Problems                    | Title or statement resemble other Problems                                      | Up to three, the closest first. While they are out of view, the header says how many there are      |
| Similar Problem not shown           | The one opened over the form is loading, was deleted or can't be loaded         | A heading that says so, and "Back to your Problem"                                                  |
| Title taken                         | Another Problem has the same Title                                              | The reason and the way to the other one after a pause in typing, as an error once the field is left |
| Something missing or too long       | "Add Problem" is pressed                                                        | The reason at each field, with the focus in the first one                                           |
| Adding, linking, renaming, deleting | Saving takes long                                                               | "Adding …" and the like; a second press does nothing                                                |
| Closed while adding                 | The form is closed before the answer is in                                      | "Still adding …", then the result                                                                   |
| Not saved, logged out               | A change fails                                                                  | The reason where the change was started. Typed text stays, and the button tries again               |
| Answer lost                         | Adding a Problem gets no answer                                                 | That it may not be added. Trying again looks for it first, so it is never added twice               |
| Added before a change               | A try without an answer was saved, and the text was changed before the next one | That it was added without the change, and "Look at it". "Add Problem" then adds a second one        |
| Title taken meanwhile               | An Agent used the Title just before                                             | The form stays, with the reason at the Title                                                        |
| Changed by an Agent                 | The Problem was renamed since it was opened                                     | The new Title and "Load the new version". Typed text stays                                          |
| Unfinished new Problem              | Someone goes back from a new Problem in the capture form                        | A row with "Continue" and "Discard". Capturing waits for one of them                                |
| Problem saved, Idea not             | The new Problem is saved and capturing the Idea fails                           | What was saved and what wasn't. Trying again uses the same Problem                                  |
| Can't be deleted yet                | "Delete …" is pressed while Ideas are linked                                    | The linked Ideas, merged ones marked, and "Review these Ideas". No button to delete                 |
| Linked meanwhile                    | An Idea is linked while the dialog is open                                      | Nothing is deleted, and the dialog changes to the one above                                         |
| Problem gone                        | The Problem was deleted                                                         | A message and the way back to the Problems                                                          |
| Very long text                      | Title and statement at their limits                                             | Both wrap in full; in the list the statement ends in "…"                                            |

Missing permission can't occur, because every Account may change every Problem.

## Controls

| Control                                   | What it does                                                                                                          | When it fails or is undone                           |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Arrow beside "Capture"                    | Opens the menu with "Capture an Idea" and "Add a Problem"                                                             |                                                      |
| Add a Problem                             | Opens the empty form over the current screen                                                                          |                                                      |
| Add Problem, in the form                  | Checks both fields and saves. Ctrl or Cmd with Enter does the same                                                    | The form stays with everything in it                 |
| Cancel, Escape, Back                      | Discard the text and close the form. A tap beside the form does nothing                                               | Final                                                |
| A similar Problem                         | Opens it over the form with its statement and Ideas                                                                   | "Back to your Problem" keeps the text                |
| Open it instead                           | Leaves the form for that Problem and discards the text                                                                | Final                                                |
| Open the Problem, Add another             | Offered after adding                                                                                                  |                                                      |
| Search and groups                         | Search Title and statement: every word, in any order and form, with or without accents. Both groups keep their counts | "Clear search"                                       |
| A Problem in the list                     | Opens it beside the list, on the phone on a page of its own. The focus moves to its Title                             | "Back to the list" for the keyboard, Back otherwise  |
| Rename, Rewrite the statement             | Open a form where the text stands                                                                                     | Undo. Escape keeps the draft                         |
| Capture an Idea for this                  | Opens the capture form with the Problem linked, and returns to the Problem afterwards                                 | The Problem can be removed in the form               |
| Capture another for this Problem          | Opens the capture form again with the same Problem                                                                    |                                                      |
| Link an existing Idea                     | Searches all Ideas, likely ones first. Merged and already linked ones are greyed out with the reason                  | Undo                                                 |
| An Idea on the street                     | Opens the Idea. Its link at the top leads back to the Problem                                                         |                                                      |
| Delete …                                  | Asks first and deletes, or shows which Ideas are still linked                                                         | Final                                                |
| Review these Ideas                        | Opens the Ideas filtered by this Problem, in all groups. A single Idea opens directly                                 |                                                      |
| Add “…” as a new Problem, while capturing | Opens the two fields in place of the search, with the Title filled in                                                 | "Back" keeps the text                                |
| Add and link                              | Links the new Problem. "Capture" does the same when it is complete                                                    | It can be changed or removed until the Idea is saved |

## Open findings

Three detailed reviews by independent reviewers led to three rounds of fixes. The last reviewer confirmed 23 of 26 findings as fixed. The one thing they rate Blocking is that closing the form discards the text. That is the user's decision, see above. All other Blocking and Major findings are fixed. All three reviewers reported that some of the user's remarks were visible to them, so they weren't fully independent.

These changes after the last review were only tested by their author: the message after capturing never covers the new Idea, the link at the top of an Idea stays on one line, and "Undo" closes when the Idea is left.

**Still open, all Minor**

1. On the street, the Idea Type is visible only as the color of the Building. It is also in the tooltip and in the name for screen readers.
2. On the phone, the two groups are buttons and not a menu.
3. A Problem with few Ideas leaves much of the panel empty on the desktop.

**Unverified:** a real phone with its keyboard, a real screen reader, text-only enlargement, and how smooth the motion is.

## Departures from the prototype

| Screen                          | Part                                                              | Measure                                     | Prototype                                                      | App                             | Where      | Why                                                                                                                           |
| ------------------------------- | ----------------------------------------------------------------- | ------------------------------------------- | -------------------------------------------------------------- | ------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------- |
| message with one action or none | Message                                                           | spacing                                     | 18px at the left, 6px between its parts, 10px beside an action | 14px, 2px and 8px               | phone      | Every message looks the same, as on an Idea's page                                                                            |
| problems                        | Message that the Problems could not be loaded again               | shown                                       | no                                                             | yes                             | everywhere | After a change is saved the list is loaded again. When that fails, it may be out of date, and the prototype has no such state |
| problem-changed                 | What failed                                                       | wording                                     | “Research Agent renamed this Problem to …”                     | “This Problem was renamed to …” | everywhere | The backend doesn't say who changed a Problem, so the sentence names no one and is a line shorter                             |
| problem-changed                 | What failed                                                       | height                                      | 140px                                                          | 116px                           | desktop    | The backend doesn't say who changed a Problem, so the sentence names no one and is a line shorter                             |
| problem-changed                 | Icon of what failed                                               | distance from the top of the part beside it | 61px                                                           | 49px                            | desktop    | The backend doesn't say who changed a Problem, so the sentence names no one and is a line shorter                             |
| problem-changed                 | Text of what failed                                               | height                                      | 120px                                                          | 96px                            | desktop    | The backend doesn't say who changed a Problem, so the sentence names no one and is a line shorter                             |
| problem-changed                 | Load the new version                                              | distance from the top of the part beside it | 49px                                                           | 37px                            | desktop    | The backend doesn't say who changed a Problem, so the sentence names no one and is a line shorter                             |
| problem-link-form               | The other Ideas, before a search                                  | shown                                       | no                                                             | yes, after the likely ones      | everywhere | The search is shared with linking an Idea while capturing                                                                     |
| problem-link-form               | The Ideas are loading or could not be loaded                      | shown                                       | no                                                             | yes                             | everywhere | The Ideas are loaded when the form opens, and the prototype has no such state                                                 |
| delete-problem-linked-meanwhile | The linked Ideas could not be loaded                              | shown                                       | no                                                             | yes                             | everywhere | The Ideas are loaded again once the backend refuses, and the prototype has no such state                                      |
| problems                        | Messages “… was not deleted” and “… is gone”                      | shown                                       | no                                                             | yes                             | everywhere | The dialog was closed before deleting failed, or someone else deleted the Problem; otherwise nothing would say so             |
| add-problem                     | Alexandria didn’t answer, or added the Problem before a change    | shown                                       | no                                                             | yes                             | everywhere | Otherwise nobody knows whether the Problem was added. Capturing says the same                                                 |
| similar-problem                 | The Problem is loading, gone or can’t be loaded                   | shown                                       | no                                                             | yes                             | everywhere | The dialog has an address of its own, and the prototype has no such state                                                     |
| problem-added                   | Messages “… may not be added” and “… because you were logged out” | shown                                       | no                                                             | yes                             | everywhere | The form was closed before the answer was in; otherwise nothing would say so                                                  |
| similar-problem                 | Error of an empty Title behind the dialog                         | shown                                       | no                                                             | yes                             | everywhere | Every form shows the errors of a field once it is left. The prototype waits for “Add Problem”                                 |
| capture-new-problem             | Link beside a similar Problem                                     | wording                                     | “Link it instead”                                              | “Link X instead”                | everywhere | Its name for screen readers was another one than the visible words. With a long Title it wraps                                |
| capture-new-problem             | Link it instead                                                   | width                                       | 87.9px                                                         | 192.9px                         | desktop    | “Link X instead” names the Problem, so it is as wide as its Title                                                             |
| capture-new-problem             | Link it instead                                                   | distance from the left                      | 822.1px                                                        | 717.1px                         | desktop    | “Link X instead” names the Problem, so it is as wide as its Title                                                             |
| capture-new-problem             | Link it instead                                                   | width                                       | 87.9px                                                         | 147.1px                         | phone      | “Link X instead” names the Problem, so it is as wide as its Title                                                             |
| capture-new-problem             | Link it instead                                                   | height                                      | 33px                                                           | 54px                            | phone      | “Link X instead” names the Problem, so it is as wide as its Title                                                             |
| capture-new-problem             | Link it instead                                                   | distance from the left                      | 269.1px                                                        | 209.9px                         | phone      | “Link X instead” names the Problem, so it is as wide as its Title                                                             |
| capture-new-problem             | Link it instead                                                   | space inside left                           | 0px                                                            | 4.1px                           | phone      | “Link X instead” names the Problem, so it is as wide as its Title                                                             |
| capture-problem-added           | Alexandria didn’t answer, or added a new Problem before a change  | shown                                       | no                                                             | yes                             | everywhere | Otherwise nobody knows whether the Problem was added. Adding a Problem says the same                                          |
| capture-problem-added           | One of several new Problems was not added                         | shown                                       | no                                                             | yes                             | everywhere | It names those that are added                                                                                                 |
| capture-problem-added           | “The new Problems are added, but …”                               | shown                                       | no                                                             | yes                             | everywhere | The prototype only has the sentence for one                                                                                   |
| captured-for-problem            | Messages that name an added, taken or possibly added Problem      | shown                                       | no                                                             | yes                             | everywhere | The form was closed before the answer was in; otherwise nothing would say what was saved                                      |
| problems                        | Boards over a Shelved Building                                    | shown                                       | no                                                             | yes                             | everywhere | They tell it from a merged original, as in every list of Ideas                                                                |

## For the implementer

This Prototype shows look and behavior; its code is throwaway.

- Nothing here needs a backend change. The Ideas of each Problem come from `GET /api/ideas`, which already returns the Problems of every Idea.
- `GET /api/problems?search=` only finds the exact character sequence. The search described here runs in the frontend over all Problems.
- A new Problem from the capture form is a request of its own before the Idea is captured. If capturing then fails, the retry must link the Problem that was already added.
- If the answer to adding a Problem is lost and the retry reports the Title as taken, the Problem may be the one just added. Check that before showing the error.
- The form for a Problem has an address of its own, like capturing.
- How the Prototype finds similar Problems, by shared word stems with rare ones counting more, is only an example.
- This Prototype contains the capture form, the Ideas list and the Idea's page of the earlier runs. Where they differ from [Capture an Idea](../capture-an-idea/record.md) in how Problems are added or linked, this one counts. For everything else, the earlier records do.
