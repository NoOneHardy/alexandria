# Record: The Village

The approved goals are in [brief.md](brief.md), the design is in [prototype.html](prototype.html), and the rules every screen shares are in [DESIGN.md](../../../DESIGN.md). It extends the design of [Problems](../problems/record.md).

## Why this one won

Three prototypes with the same scene, card, pins and signs were compared:

- **A, the model:** the whole Village is turned and zoomed like a model on a table. A selected Building shows its next form as a dashed outline.
- **B, the stroll:** one walks from Neighbourhood to Neighbourhood at street level, led by a signpost.
- **C, the years (chosen):** one moves over the Village like over a map, and a timeline replays how it grew.

The user's words: "I love the animation of building the village over time. And I think this is the best way of moving through the village." Nothing was borrowed from A or B.

## Decisions along the way

- **For wandering only:** deciding, searching and filtering stay on the Ideas page.
- **No title panel on the scene.** All three had one with the heading and a link to the list of Ideas. The user had it removed, since "Ideas" in the header leads there. The heading is still there for screen readers.
- **Pressing a Building opens a card** instead of the Idea. This costs one more press than in the running app, but works the same by touch, and one stays in the Village.
- **A pin without a count or a list.** The reviewer suggested a line such as "13 need you". The line in the timeline only explains the pin, because the Village should not become a to-do list.
- **See-through signs**, so that they hide nothing. By touch, the first tap makes a sign solid and the second opens the Problem.
- **Evening light in dark mode**, which changes today's rule that the scene is lit the same in both modes.
- **Today's Plots in the past:** the timeline shows every Building where it stands today, even if it stood elsewhere then. Ideas that were merged later don't appear.

## What the timeline shows where the prototype has no example

- **Contributions without a date** count as made before the first day. Such an Idea stands there from the start, in the form they had led to. If none has a date, there is no timeline.
- **A Building before its Scale was chosen** is Small. After that it has the Scale it had on that day.
- **A changed Scale** changes the Building on its day, but the timeline doesn't name it. The maintainer decided so, because the Scale is normally chosen before the Idea is Shaped.
- **The Idea Type is always the one of today.** An Idea of the type Other therefore has no stages in the past, and one that came back from Other starts again as a Brick.
- **The model of a Custom Building Set** stands only on days when the Idea was in the stage it is in today. In another stage the default form stands, because the backend sends only the model of today's stage. The maintainer preferred this to today's model, which would look finished too early.
- **The roads of a day** lead only to Cells in which a Building stands.
- **An Idea from a Merge** "came from a Merge". Its originals don't appear.
- **A long timeline** names at most seven months or years. A last change in another year names that year.
- **Capturing an Idea** while a past day is shown leads back to today, where its Brick stands.

## States

| State                       | When it occurs                                   | What it shows                                                            |
| --------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------ |
| Loading                     | The Village is being fetched                     | Grey blocks in the shape of a skyline                                    |
| Not loaded                  | The backend can't be reached                     | A message and "Try again"                                                |
| No 3D graphics              | The browser has no WebGL                         | A message and the way to the list of Ideas                               |
| First use                   | There are no Ideas yet                           | What a Building is, and "Capture your first Idea"                        |
| First day                   | Everything was captured today                    | The Bricks, without a timeline                                           |
| Nothing needs you           | No Idea has an open reason                       | No pins, and no line that explains them                                  |
| Proposals not loaded        | Only the Proposals fail                          | A note that Ideas with one are not marked, and "Try again"               |
| Selected Idea deleted       | An Agent deletes it meanwhile                    | The card closes and a note says that its Building is gone                |
| A date in the past          | The timeline is moved or plays                   | The Buildings, roads and signs of that day, without pins                 |
| Selected, but not there yet | The date is before the Idea was captured         | No card and no ring. Both return once the Building stands                |
| Captured from here          | An Idea is captured over the Village             | Its Brick, and the message above the timeline                            |
| No room for a name          | Buildings, pins or other signs are in the way    | A small sign that shows the name when pressed or hovered, or none        |
| Very long Title             | An Idea's or a Problem's Title is at its limit   | It wraps in the card. A sign ends in "…" and shows all of it when solid  |
| Little height               | A phone held sideways, or a page zoomed to 200 % | The card stands at the side, and the timeline is hidden while it is open |

Missing permission can't occur, because every Account sees the whole Village. While the screen is open, changes by Agents appear with the next load, as today.

## Controls

| Control                            | What it does                                                                             | When it is undone                                                        |
| ---------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Drag, scroll or pinch              | Moves and zooms the map. It never turns                                                  | "Show the whole Village"                                                 |
| Plus, minus, whole Village         | The same by button. Zooming in moves towards the selected Building                       |                                                                          |
| A Building or its pin              | Selects it and opens the card. The view moves only if the Building would be covered      | Close, Escape or a press on the ground. A view that was moved moves back |
| Hovering over a Building           | Shows Title, stage, Idea Type and what needs the person                                  |                                                                          |
| Open the Idea                      | Opens the Idea. Its link at the top leads back to the Village                            | Back keeps view, selection and date                                      |
| A sign, or the Problem in the card | Opens the Problem. The Brickyard's sign only names it                                    | Back                                                                     |
| Play                               | Replays the Village from the first Idea to today in about 13 seconds                     | Pause, or moving the timeline                                            |
| Timeline                           | Shows the Village on that day and names the last change. The arrow keys move it by a day | "Back to today"                                                          |

## Open findings

A detailed review by an independent reviewer found nothing Blocking, five Major and seven Minor findings. All were fixed, and their retests passed. The changes after the review were only tested by their author. An earlier light review of all three prototypes was cancelled after the user had chosen. The reviewer reported that some of the user's remarks were visible to them, so they weren't fully independent.

**Still open, all Minor**

1. With little room, some Neighbourhoods show only a small sign, and at 844 × 390 px two show none until one zooms in.
2. There is no button for moving the map sideways without dragging.
3. On a wide, flat Village the arrival view leaves much empty ground above and below.

**Unverified:** a real phone, pinching, text-only enlargement, how smooth the motion is, and the cars, because the sample Village has no busy road.

## Departures from the prototype

| Screen                                 | Part                                 | Measure                                     | Prototype                                                | App                                | Where      | Why                                                                                                                        |
| -------------------------------------- | ------------------------------------ | ------------------------------------------- | -------------------------------------------------------- | ---------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------- |
| village                                | Wide Village on an upright screen    | direction of the view                       | from the side, so that it fills the height               | from the front, as on a desktop    | phone      | The Buildings face the front. From the side, one doesn't see what they look like                                           |
| village-card, village-hovered-building | Stage of an Other-type Idea          | wording                                     | "Other" in place of the stage and again as the Idea Type | "Other" once                       | everywhere | It has no stage, so the prototype says the same word twice                                                                 |
| village-solid-sign                     | Solid sign while the map moves       | place                                       | stays at its old place on the screen                     | moves along with its Neighbourhood | everywhere | It would drift away from what it names                                                                                     |
| village-solid-sign                     | Solid sign at the top or bottom edge | place                                       | is cut off                                               | stays wholly on the Village        | everywhere | It has to show the whole name                                                                                              |
| village-timeline-past                  | Back to today                        | height                                      | 21px                                                     | 24px                               | desktop    | Its pressable area reaches 3px further up, because it lies right above the slider and the accessibility scan asks for 24px |
| village-timeline-playing               | Back to today                        | height                                      | 21px                                                     | 24px                               | desktop    | Its pressable area reaches 3px further up, because it lies right above the slider and the accessibility scan asks for 24px |
| village-timeline-past                  | Back to today                        | height                                      | 22.5px                                                   | 25.5px                             | phone      | As on the desktop                                                                                                          |
| village-timeline-playing               | Back to today                        | height                                      | 22.5px                                                   | 25.5px                             | phone      | As on the desktop                                                                                                          |
| village-timeline-past                  | Back to today                        | space inside top                            | 2px                                                      | 5px                                | everywhere | As above; the text stays in its place                                                                                      |
| village-timeline-playing               | Back to today                        | space inside top                            | 2px                                                      | 5px                                | everywhere | As above; the text stays in its place                                                                                      |
| village-timeline-past                  | Back to today                        | distance from the top of the part beside it | 2px                                                      | -1px                               | desktop    | As above                                                                                                                   |
| village-timeline-playing               | Back to today                        | distance from the top of the part beside it | 2px                                                      | -1px                               | desktop    | As above                                                                                                                   |
| village-timeline-past                  | Back to today                        | distance from the top of the part beside it | 1px                                                      | -2px                               | phone      | As above                                                                                                                   |
| village-timeline-playing               | Back to today                        | distance from the top of the part beside it | 1px                                                      | -2px                               | phone      | As above                                                                                                                   |

## For the implementer

This Prototype shows look and behavior; its code is throwaway.

- The scene is the running app's own: the Prototype bundles `frontend/src/app/village/scene` and the planner of `backend/src/village`. Only colors, light, camera, pins and signs are new.
- The timeline needs no backend change. `GET /api/ideas` returns each Idea's Contributions, and `captured`, `merged`, `stage-changed` and `graduated` say when it reached a stage. An Idea from a Merge starts with `merged`.
- `createdAt` of a Contribution can be null for old entries. Decide what the timeline shows for them; the sample data has none.
- In the Prototype, Graduated Ideas have a `stage-changed` entry instead of `graduated`, and changes between the first and the last stage have invented dates.
- Buildings before their Scale was chosen are shown as Small.
- Shelved Buildings are placed separately, so that their windows stay dark.
- `CODING_STANDARDS.md` (Styles) says that the scene is lit the same in both modes, and `GLOSSARY.md` calls the Village "the main view". Both change with the implementation.
