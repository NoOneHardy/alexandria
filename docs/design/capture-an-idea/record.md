# Record: Capture an Idea

The approved goals are in [brief.md](brief.md), the design is in [prototype.html](prototype.html), and the rules every screen shares are in [DESIGN.md](../../../DESIGN.md). It extends the designs of [Mature an Idea](../mature-an-idea/record.md), [Merge Ideas](../merge-ideas/record.md) and [Graduate an Idea](../graduate-an-idea/record.md).

## Why this one won

Three prototypes with the same content and look were compared:

- **A, three Bricks:** a sheet over the current screen, on the desktop a dialog. Each required part lays one of the three bricks of a Spark. Related Ideas are one line that opens when pressed.
- **B, its first page:** a full page laid out like the page the Idea will have, with related Ideas listed openly.
- **C, the neighbours:** the new Brick stands on a street beside the Buildings of related Ideas, and a Link lays a path between them.

The chosen design is **A with the list of related Ideas from B**. The user's words: "I like option A. But I don't like that these related ideas are hidden by default. Can we use the related idea display of option B? and the rest from option A. I think we don't even need the link button, because when we click on the idea we can link it anyway." Nothing was taken from C.

## Decisions along the way

- **Title first**, then Core Statement, then Idea Type, all visible together. No Idea Type is preselected.
- **Everything optional** waits behind "Add more": Questions, Assumptions, Scale, existing Problems and Links. A new Problem is written on the Idea's page.
- **Closing discards the text without a message**, and "Capture" always opens empty. Every reviewer reported this as lost input and suggested a message with "Undo". The user decided against it, twice.
- **No Undo after capturing.** The message offers "Open the Idea" and "Capture another".
- **Related Ideas** can only be looked at and linked. Adding the thought to one of them as a Note was left out. A merged Idea among the matches leads to the Idea it was merged into.
- **A Link** always goes from the new Idea to the other one, and its kind is never preselected.
- **The selector for the Idea Type** keeps its small colored squares. Larger drawings for each type were tried and taken back.
- **No hint beside "Related Ideas".** The arrow on each row says that it opens. The user found the section too full with the hint.

## States

| State                         | When it occurs                                               | What it shows                                                                                                                                                                    |
| ----------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Empty form                    | "Capture" is pressed                                         | Three dashed bricks, what is needed, and the focus in the Title                                                                                                                  |
| Ready                         | All three required parts are valid                           | Three solid bricks in the color of the Idea Type and "Ready to capture". For Other, the tree                                                                                     |
| No related Ideas              | Nothing similar exists                                       | Nothing                                                                                                                                                                          |
| Related Ideas                 | Title or Core Statement resemble other Ideas                 | Up to three rows. While they are below the visible part of the form, the header says how many there are                                                                          |
| Linked                        | A related Idea was linked                                    | Its row names the kind of Link                                                                                                                                                   |
| Related Ideas not loaded      | The other Ideas are loading or can't be loaded               | One sentence. Capturing still works                                                                                                                                              |
| Something missing or too long | "Capture" is pressed                                         | The reason at each field, with the focus in the first one                                                                                                                        |
| Title taken                   | Another Idea has the same Title                              | The reason and "Look at it" after a pause in typing, as an error once the field is left                                                                                          |
| Capturing                     | Saving takes long                                            | "Capturing …"; a second press does nothing, and "Cancel" turns into "Close"                                                                                                      |
| Closed while capturing        | The form is closed before the answer is in                   | "Still capturing …", then the result                                                                                                                                             |
| Not saved, logged out         | Capturing fails                                              | The reason above the buttons. Everything typed stays, and the button tries again                                                                                                 |
| No answer                     | Nobody knows whether the Idea was saved                      | The same place says so. Trying again first looks for the Idea                                                                                                                    |
| Captured before a change      | A retry with changed text finds the Idea of the first try    | The first Idea is named with a link to it, and that it has no Links. Everything typed stays, and "Capture" then adds a second Idea                                               |
| Title taken meanwhile         | An Agent used the Title just before                          | The form stays, with the reason at the Title                                                                                                                                     |
| Captured                      | The Idea is saved                                            | The person is back where they were. A message names the Idea, its stage and the number of Links                                                                                  |
| Captured, but not linked      | The Idea is saved and a Link isn't                           | Which Link is missing, with "Try to link again". The message stays until it is closed or used. If the session ended in between, it is shown after logging in, without the button |
| Several in a row              | "Capture another" is pressed                                 | An empty form that offers the last two captured Ideas for linking, listed below the related ones                                                                                 |
| First use                     | There are no Ideas yet                                       | An invitation to capture the first Idea. Afterwards the start page shows its group, not an empty Needs you                                                                       |
| Very low screen               | The phone is held sideways with its keyboard, or strong zoom | Header, fields and buttons scroll together                                                                                                                                       |

Missing permission can't occur, because every Account may capture Ideas.

## Controls

| Control                                | What it does                                                                           | When it fails or is undone                         |
| -------------------------------------- | -------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Capture, in the header                 | Opens the empty form over the current screen                                           |                                                    |
| Enter in the Title                     | Goes on to the Core Statement                                                          |                                                    |
| Capture, in the form                   | Checks the parts, saves the Idea, then its Links. Ctrl or Cmd with Enter does the same | The form stays with everything in it               |
| Cancel, Escape, Back                   | Discard the text and close the form. A tap beside the form does nothing                | Final                                              |
| A related Idea                         | Opens it over the form, with its Core Statement, Problems and open Questions           | Back returns to the form with everything typed     |
| Builds On, Alternative To, Conflicts … | Keep the Link until the Idea is captured, and return to the form                       | "Remove the Link", or pressing the same kind again |
| "3 related Ideas", in the header       | Scrolls to the list                                                                    |                                                    |
| Add more                               | Opens the optional parts. Closed, it says what is already in them                      |                                                    |
| Link an Idea                           | Searches all Ideas. Merged and already linked ones are greyed out with the reason      |                                                    |
| Open the Idea                          | Leads to the page of the new Idea                                                      |                                                    |
| Capture another                        | Opens an empty form                                                                    |                                                    |
| Try to link again                      | Sends only the missing Links                                                           | The message appears again                          |

## Open findings

Three detailed reviews by independent reviewers found one thing Blocking: closing the form discards the text without a message. That is the user's decision, see above. All their Major findings are fixed. The changes after the third review were only tested by their author: real matches come before the Ideas captured in a row, rows keep their place while someone types, the note about a taken Title waits for a pause, and the focus ring of "3 related Ideas" is complete. All three reviewers reported that some of the user's remarks on earlier versions were visible to them, so they weren't fully independent.

**Still open, all Minor**

1. On the desktop start page, "Capture" is an outlined button and stands out less than on the phone, where it is black. This belongs to the look of the first run.
2. On a narrow phone, the line at the top wraps when a taken Title and both other parts are missing, and the form moves down by one line.
3. The type Physical Product is green like the buttons. This also belongs to the look of the first run.

**Unverified:** a real phone with its keyboard, above all whether "Capture" stays above the keyboard in Safari, a real screen reader, and how smooth the motion is.

## Departures from the prototype

| Screen                                      | Part                                      | Measure   | Prototype                                 | App                               | Where      | Why                                                                                       |
| ------------------------------------------- | ----------------------------------------- | --------- | ----------------------------------------- | --------------------------------- | ---------- | ----------------------------------------------------------------------------------------- |
| capture-idea-search, capture-problem-search | Area of the search                        | scrolling | the form stays while the field is visible | the whole area scrolls into sight | everywhere | Otherwise the matches can lie out of sight below the edge                                 |
| related-idea                                | Error of an empty Title behind the dialog | shown     | no                                        | yes                               | everywhere | Every form shows the errors of a field once it is left. The prototype waits for “Capture” |

## For the implementer

This Prototype shows look and behavior; its code is throwaway.

- The form has an address of its own, so that it can be put on the home screen. The browser's Back closes a related Idea first and then the form.
- A Link is a second request after the Idea is saved, through the existing endpoint for Links. The domain model, the backend and the MCP tools stay as they are.
- If the answer to a capture is lost and the retry reports the Title as taken, the Idea may be the one just captured. Check that before showing the error, so that nobody captures it twice under another Title.
- The Prototype asks the browser to shrink the page for the on-screen keyboard (`interactive-widget=resizes-content`). Safari may not do that, so "Capture" has to stay above the keyboard there in another way.
- How the Prototype finds related Ideas, by shared words with rare ones counting more, is only an example.
- This Prototype contains the start page and the Idea page of the first run. Where they differ from [Graduate an Idea](../graduate-an-idea/record.md), that one counts.
