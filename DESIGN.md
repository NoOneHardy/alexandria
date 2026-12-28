---
version: alpha
name: Alexandria
colors:
  primary: '#0F6B45'
  primary-hover: '#0B5035'
  primary-tint: '#E0F1E8'
  on-primary-tint: '#0B5035'
  on-primary: '#FFFFFF'
  background: '#F3F5F3'
  surface: '#FFFFFF'
  surface-inset: '#F3F5F3'
  hover: '#E8ECE9'
  text: '#171A18'
  text-muted: '#58605A'
  line: '#DFE4E0'
  field-line: '#858D87'
  warning: '#A14A12'
  error: '#B3261E'
  building-panel: '#E6EFE9'
  building-roof: '#4D5650'
  building-trim: '#FBF3E4'
  building-trim-line: '#B8B2A4'
  building-window: '#FFFFFFD9'
  building-door: '#3C342B'
  building-trunk: '#3C342B'
  building-trunk-on-page: '#3C342B'
  building-line: '#4D5650'
  building-ground: '#9AA39D'
  building-outline: '#6D7871'
  building-outline-fill: '#FFFFFF88'
  building-street: '#AAB5AD'
  type-software: '#3F7FAE'
  type-physical-product: '#2F8A63'
  type-business: '#A86F14'
  type-creative-work: '#B05C80'
  type-other: '#6D8450'
  dark-primary: '#6FD3A2'
  dark-primary-hover: '#93E2BB'
  dark-primary-tint: '#1E3A2D'
  dark-on-primary-tint: '#B5EBD0'
  dark-on-primary: '#0C1A13'
  dark-background: '#121212'
  dark-surface: '#1F1F1F'
  dark-surface-inset: '#2A2A2A'
  dark-hover: '#333333'
  dark-text: '#EDEDED'
  dark-text-muted: '#A8A8A8'
  dark-line: '#383838'
  dark-field-line: '#7A7A7A'
  dark-warning: '#F0A875'
  dark-error: '#FF9D94'
  dark-building-panel: '#292929'
  dark-building-roof: '#8C948F'
  dark-building-trim: '#D9D2C4'
  dark-building-trim-line: '#777777'
  dark-building-window: '#0E0E0EBF'
  dark-building-door: '#1B1713'
  dark-building-trunk: '#1B1713'
  dark-building-trunk-on-page: '#94806A'
  dark-building-line: '#A3ABA6'
  dark-building-ground: '#666666'
  dark-building-outline: '#9AA39D'
  dark-building-outline-fill: '#00000033'
  dark-building-street: '#555555'
  dark-type-software: '#6EA9D4'
  dark-type-physical-product: '#5FB990'
  dark-type-business: '#D9A650'
  dark-type-creative-work: '#D58AAA'
  dark-type-other: '#9AB37C'
typography:
  title-page:
    fontFamily: Figtree
    fontSize: 34px
    fontWeight: 720
    lineHeight: 1.15
  title-lead:
    fontFamily: Figtree
    fontSize: 28px
    fontWeight: 700
    lineHeight: 1.2
  statement:
    fontFamily: Figtree
    fontSize: 19px
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: Figtree
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: Figtree
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.5
  button:
    fontFamily: Figtree
    fontSize: 16px
    fontWeight: 550
    lineHeight: 1.5
  supporting:
    fontFamily: Figtree
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  hint:
    fontFamily: Figtree
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.5
rounded:
  swatch: 4px
  small: 8px
  control: 12px
  message: 14px
  menu: 16px
  dialog: 18px
  section: 20px
  lead: 24px
spacing:
  page: 24px
  page-phone: 16px
components:
  button-primary:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.on-primary}'
    typography: '{typography.button}'
    rounded: '{rounded.control}'
    padding: 8px 16px
  button-primary-hover:
    backgroundColor: '{colors.primary-hover}'
  button:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.text}'
    typography: '{typography.button}'
    rounded: '{rounded.control}'
    padding: 8px 16px
  button-small:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.text}'
    typography: '{typography.button}'
    rounded: '{rounded.control}'
    padding: 5px 14px
  button-delete:
    backgroundColor: '{colors.error}'
    textColor: '{colors.on-primary}'
    typography: '{typography.button}'
    rounded: '{rounded.control}'
    padding: 8px 16px
  icon-button:
    textColor: '{colors.text-muted}'
    rounded: '{rounded.control}'
    size: 40px
  field:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.text}'
    typography: '{typography.body}'
    rounded: '{rounded.control}'
    padding: 9px 12px
    height: 44px
  menu:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.text}'
    rounded: '{rounded.menu}'
    padding: 6px
  dialog:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.text}'
    rounded: '{rounded.dialog}'
    padding: 24px
    width: 460px
  sheet:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.text}'
    rounded: '{rounded.lead}'
    width: 620px
  message:
    backgroundColor: '{colors.text}'
    textColor: '{colors.background}'
    rounded: '{rounded.message}'
    padding: 6px 8px 6px 18px
  requirement:
    backgroundColor: '{colors.primary-tint}'
    textColor: '{colors.on-primary-tint}'
    rounded: '{rounded.control}'
  lead:
    backgroundColor: '{colors.surface}'
    rounded: '{rounded.lead}'
  sections:
    backgroundColor: '{colors.surface}'
    rounded: '{rounded.section}'
---

## Overview

Alexandria feels friendly, steady and hopeful. A screen shows what needs the person now. Everything else is one step away.

## Which source counts

How a screen looks is decided in this order:

1. **Its prototype**, `docs/design/<screen>/prototype.html`, from the maintainer's choice until its screens are built: sizes, spacing, weights, icons, layout, order and wording, on desktop and phone, in light and dark mode. Only its example content and its "Prototype: show a state" bar don't count.
2. **The running app**, for a screen that is built. Its look was approved, so it changes only when an issue or the maintainer asks for it.
3. **This file**, for everything new that no prototype shows. It holds the shared look; values that only one screen has are in the app alone.

Where the app and this file differ, ask the maintainer which one is right, then correct the other.

The record in `docs/design/<screen>/record.md` decides how the screen behaves and says why it looks as it does. Its table "Departures from the prototype" is what the maintainer approved.

While a screen has a prototype:

- **A departure from it** needs the maintainer's approval first, also where the prototype breaks a rule of ours or fails the accessibility scan. Once approved, it is noted in the screen's record under "Departures from the prototype", with what differs and why, as [the comparison](docs/agents/prototype-comparison.md#approving-a-departure) reads it.
- **Something the app shows and the prototype doesn't** goes, unless the maintainer decides otherwise. When it may have to stay, such as a function that would be lost, ask before removing it.
- **Something the prototype shows and an open issue builds** is not a difference until that issue.
- **Once all its screens are built**, it is deleted as in [Deleting a prototype](docs/agents/prototype-comparison.md#deleting-a-prototype). From then on the app and this file count.

## Colors

- The page is pale grey-green with white surfaces. In dark mode it is near-black with neutral grey surfaces, without a tint.
- A row, an entry or a control without a surface of its own takes the hover color under the pointer. What is set into a surface, such as an open form or raw text, takes the inset color.
- Drawings that show a change stand on the building panel color.
- A filled green button marks the next action: one per screen, plus one in an open form. Plain green is for what waits for a decision, links, checks and "new".
- Rust is for Refuted and other warnings, red for errors and deleting. An icon or a word always goes with the color.
- Software is blue, Physical Product green, Business amber, Creative Work pink and Other olive. These colors appear only in Building drawings and in a small swatch next to the type's name, never on text or buttons.
- In dark mode the Village stands in evening light with lit windows. Shelved Buildings stay dark.

## Typography

Figtree is the only typeface, regular for reading and semibold for what someone scans for. Screen titles are 28 to 34 px (21 to 27 px on the phone), main text is 16 px, supporting text 13 to 15 px. Buttons and links that act have weight 550, labels and Titles in a list 600, such Titles with a line height of 1.3. The name Alexandria is 21 px with weight 750.

Screen titles are set a little tighter: -0.02em at 34 px, -0.015em at 28 px.

The name Alexandria is set tighter by 0.02em, by 0.01em outside the app. Counts and times that stand below each other use figures of equal width.

A Core Statement on an Idea's page is 19 px (17 px on the phone), at most 62 characters wide and 8 px below its title. In a dialog and in a proposed Spark it is 17 px, and 6 px below the title there. A proposed Spark in the leading card has it in 16 px, 4 px below.

## Layout

- Content is at most 1240 px wide, with 24 px at each side. It starts 4 px below the header and ends 90 px above the bottom of the page.
- The phone ends at 760 px. There, content has 16 px at each side, starts right below the header and ends 40 px above the bottom, with 120 px more while a message shows and 190 px more while one with two actions does.
- Up to 1080 px, the desktop gets tighter: columns stand 24 px apart instead of 40 px, side columns are narrower, such as 320 px for the card on an Idea's page and 300 px for the drawing in the leading card, and the list of Ideas has two columns instead of three.
- On the desktop, the raised card beside a long column stays in sight, 16 px from the top. On an Idea's page it does so only in a window at least 720 px high, so that its last buttons are never out of reach.
- The Village is the one screen without the 1240 px limit: its scene fills everything below the header, and controls lie on it as small raised surfaces.
- What needs a decision comes first, with its action right there.
- Groups are buttons with counts above the list, so nobody scrolls past one group to reach another. On the phone they are a menu with the same counts. Two groups that fit side by side stay buttons on the phone.
- A decision about several Ideas gets a view of its own: the Ideas on the left, the result on the right in the only raised card, with the action in it. On the phone the action stays at the bottom edge.
- Once an Idea is Graduated, its page leads with what went along: the link and the Hand-off Brief in the raised card. The Idea as it is now stands beside it as closed rows, on the phone below it.
- Screens outside the app, such as logging in, have no header, only the name Alexandria. They show one message and at most one filled button, centred above a street of Buildings.

## Elevation & Depth

Only the most important surface has a soft shadow. Lists have neither cards nor borders. In a list with the opened item beside it, the opened row is outlined with 1.5 px in the text color.

| Shadow                                           | Light                                        | Dark                                 |
| ------------------------------------------------ | -------------------------------------------- | ------------------------------------ |
| The most important surface                       | `0 1px 2px #17221b14, 0 12px 32px #17221b0f` | `0 1px 2px #0006, 0 12px 32px #0004` |
| What floats: menus, dialogs, sheets and messages | `0 10px 30px #17221b22`                      | `0 10px 30px #000a`                  |

## Shapes

Main surfaces have 20 to 24 px corners, buttons and fields 12 px, small marks such as tags 8 px and the swatch of an Idea Type 4 px. Menus have 16 px, dialogs 18 px and messages 14 px.

## Shared controls

"Line" and "field line" are the colors of that name, and text is 16 px with a line height of 1.5 unless a size is given.

### Buttons and links

| Control                   | Size and padding                                  | Look                                                                                                                                                 |
| ------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button                    | at least 40 px tall, 8 px 16 px, 8 px to its icon | Surface, 1 px field line, 12 px corners, weight 550. It looks the same under the pointer                                                             |
| Filled button             | the same                                          | Primary with its text on it; primary hover under the pointer                                                                                         |
| Button to delete          | the same                                          | Error with the filled button's text color                                                                                                            |
| Small button              | at least 36 px tall, 5 px 14 px                   | Like the button. 8 px above it when it stands below a text                                                                                           |
| Main action               | at least 48 px tall                               | The filled button that ends a sheet or moves an Idea on                                                                                              |
| Main action inside a form | the button's                                      | Like the button, with border and text in primary, like "Add and link" while capturing, where the filled button is the form's own                     |
| Quiet button              | at least 40 px tall, 8 px 16 px                   | No surface and no border, muted text                                                                                                                 |
| Bare button               | the button's, with 8 px at each side              | No surface and no border, primary, underlined under the pointer. It stands beside other buttons, like "Show the Markdown"                            |
| Link back                 | the button's, with nothing at the left            | No surface and no border, primary, after its arrow. On the phone, a name that is too long for one line is shortened with "…"                         |
| Icon button               | 40 × 40 px                                        | No surface, muted icon, 12 px corners. Hover color and text color under the pointer                                                                  |
| Link that acts            | 6 px above and below                              | Primary, weight 550, underlined 3 px below the text                                                                                                  |
| "Add …" line              | at least 40 px tall, 6 px 10 px 6 px 0            | Primary, weight 550, 8 px after its icon, underlined under the pointer                                                                               |
| Link in a text            |                                                   | Primary, underlined                                                                                                                                  |
| Group with a count        | at least 40 px tall, 6 px 13 px                   | Muted, weight 550, 12 px corners, the count in weight 400, the hover color under the pointer. The chosen one is the text color with the page's on it |
| Small switch              | at least 36 px tall, 6 px 14 px                   | Muted, weight 550, 12 px corners. The chosen one has the hover color behind it and the text color                                                    |

- Buttons beside each other stand 8 px apart and wrap.
- On the phone, groups that stay buttons stand 2 px apart and have 6 px 10 px inside and 15 px text.
- Groups stand 4 px apart, 10 px below what is above them and 4 px above the list. Groups of another kind stand 22 px apart.
- "Capture" and the arrow beside it are one button in two parts: 12 px corners only at the outside and one line between them. The arrow's part is at least 40 px wide, 36 px on the phone.
- On the phone, the final action of a long view is docked at the bottom edge: a button at least 48 px tall and as wide as the window, on the surface color with 10 px 16 px around it and a 1 px line above. Where several buttons are docked, as for a Merge, they stay 40 px tall, with 15 px text, 10 px at each side and 6 px between them.
- "Skip to content" appears with the focus, 12 px from the top left corner: the surface color, 8 px corners, 10 px 14 px inside.
- Any other control is at least 40 px tall.
- A button that is saving is dimmed to 65% and says so ("Saving …").
- The screens outside the app have buttons of their own: at least 44 px tall, 8 px 18 px, weight 600, 10 px to the icon. They stand 12 px apart, and 10 px where they wrap. Their border turns to the text color under the pointer.
- What has the keyboard's focus has a 2 px outline in primary, 2 px away from it, in both modes.

### Icons

Icons are drawn as lines on a 24 px grid: 1.9 wide, with round ends and corners, in the color of the text beside them. They are 18 px in size, 16 px in a hint, a warning or a link back, 14 to 15 px in a tag, 20 px in the Village's controls and 22 px for the arrow between two Buildings.

### Fields

- The label stands above the field in weight 600: 16 px in a sheet, 14 px in a form that opens on a page. It is 6 px away in a sheet, 8 px on a page. The field for the Graduation Link has the label of a sheet.
- A field, a text area and a select are at least 44 px tall with 9 px 12 px inside, on the surface color, with a 1 px field line and 12 px corners. The text area of a sheet starts at 70 px, 46 px in a window up to 460 px high, and grows with its text up to 240 px.
- A placeholder is muted.
- The hint stands below in 13 px, muted. The count stands at its end, once the text is longer than 70% of its limit, and turns to the error color in weight 600 when the text is too long.
- An error takes the place of the hint in the error color and weight 550, and the field's border turns to the error color.
- A search field has its icon 12 px from the left, and its text starts at 40 px.
- A select that filters a list is at least 40 px tall, as wide as its text and at most 150 px, and muted. Once it filters, its text and border are primary. On the phone the filters share the whole row, and a 44 px button opens them; it is primary while one filters, with their number beside its icon. "Clear" behind them is a link that acts.
- On the phone the menu of groups, 150 px wide, stands before the search. While someone searches, the search takes the whole row and the menu stands below it.
- A form that opens on a page is set into it: the inset color, a 1 px line, 16 px corners, 14 px inside, 8 px between its parts and 8 px above and below it.

### Choices

- Checkboxes, radio buttons and selects are the browser's own. Checkboxes and radio buttons are 18 px in size, in primary, 10 px before their text. Their row is at least 40 px tall. The text of a checkbox that stands alone in a form has the label's 14 px in weight 600, with its second line in 13 px.
- A choice shown as a button, such as an Idea Type, is at least 44 px tall with 8 px 14 px 8 px 12 px inside (8 px 11 px 8 px 10 px on the phone), a 1 px field line, 12 px corners and weight 550. Under the pointer its border is primary. The chosen one has a 2 px border in primary on the primary tint. While none is chosen and one is needed, all their borders are in the error color. Choices stand 8 px apart, 6 px on the phone. In the form of a Merge they are 40 px tall with 6 px 12 px inside, 15 px text and 6 px between them; the chosen one has weight 600 and no tint.
- A choice with a drawing or an explanation, such as the Scale, has 14 px inside, 14 px corners and 12 px between the drawing and the text. The chosen one has the 2 px border without the tint. Where it says how two Ideas are linked, it has 12 px 14 px inside (9 px 14 px on the phone), 12 px corners, and the tint when chosen.
- The swatch of an Idea Type is 14 px in size, 8 px before the name.

### Menus

- A menu opens 4 px below its button, aligned to the button's right edge; in an entry of an opened row it ends where the row does, 4 px above the button's lower edge. It is as wide as its text and at most 300 px, on the surface color, with a 1 px line, 16 px corners, 6 px inside and the floating shadow.
- An entry is at least 40 px tall with 9 px 12 px inside, 12 px corners and weight 400, 10 px between its muted icon and its text. Under the pointer and with the focus it has the hover color. A second line is 13 px and muted.
- The menu of groups marks the chosen entry with a check at its end.
- The menu of the arrow beside "Capture" is at least 220 px wide, and on the phone ends 88 px right of its button. The menu of groups on the phone is at least 240 px wide, starts at its button's left edge and lies over it; its button is 44 px tall in weight 650 and its entries have 8 px 12 px inside.
- Entries that delete are in the error color, below a 1 px line with 6 px around it.

### Dialogs

- A dialog is 460 px wide, one that lists consequences 520 px and one that shows an Idea 560 px, always with 19 px to the window's sides. It has the surface color, a 1 px line, 18 px corners (20 px when it shows an Idea or deletes a Problem), 24 px inside and the floating shadow. The page behind it is dimmed with black at 47%.
- Its title is 20 px in weight 700, line height 1.25, 8 px above the text. Its buttons stand at the right, 20 px below the text.
- A dialog that shows an Idea or a Problem has a title of 22 px right beside its drawing, and 18 px inside on the phone.
- The dialog that graduates an Idea has its buttons 16 px below the text. On the phone it has 18 px 18 px 0 inside, and its buttons share the width and stay at the bottom edge, with 12 px 18 px 16 px around them.

### Sheets

|                       | Desktop                                     | Phone                                                      |
| --------------------- | ------------------------------------------- | ---------------------------------------------------------- |
| Width                 | 620 px                                      | the whole window                                           |
| Height                | at most 860 px and the window less 68 px    | the window less 28 px, at the bottom edge                  |
| Distance from the top | at least 44 px                              |                                                            |
| Border                | 1 px line all around                        | 1 px line at the top                                       |
| Corners               | 24 px                                       | 24 px at the top                                           |
| Head                  | 14 px 24 px                                 | 12 px 18 px 8 px                                           |
| Content               | 18 px 24 px 8 px, 14 px between fields      | 12 px 18 px 6 px, 10 px between fields                     |
| Foot with buttons     | 10 px 24 px 18 px, the buttons at the right | 6 px 18 px 12 px, the main action as wide as there is room |

- The head has the building panel color and a title of 20 px (18 px on the phone) in weight 700. A 1 px line stands above the foot. Only the content scrolls. In a window up to 460 px high the sheet fills the window with square corners, and up to 340 px all three scroll together.
- The drawing in the head is 70 × 50 px (56 × 40 px on the phone, 42 × 30 px in a window up to 460 px high), 16 px before the title. On the phone, "Cancel" has no surface and no border.
- What a form already holds, such as the Problem it was opened for or an unfinished one, stands on the primary tint with 12 px corners and 14 px at the left.
- The page behind it is dimmed like behind a dialog. On the phone the sheet rises 40 px within 0.22 s.
- What is still missing stands below the title in 14 px (13.5 px on the phone), muted. Once nothing is, it says so in weight 600 after a check. What lies out of sight, such as related Ideas, is a link at the right of the title in 14 px and weight 600.
- "Add more" is one button as wide as the content, at least 52 px tall: its icon, then its name in weight 600 above what it holds in 13 px. Each part below it starts with a 1 px line, 10 px above its heading of 15 px in weight 600, and ends 8 px below its content.
- Several texts of one kind, such as Questions, are fields without a visible label, 8 px apart, each with a 40 px icon button to remove it 4 px beside it. The hint, the error and the count stand 2 px below, as wide as both.
- What was chosen to be linked is a row at least 44 px tall: its name in weight 600, the kind of the Link in 13 px below it, and the icon button to remove it at the end.
- The Scale is chosen like an Idea Type here: two buttons that share the width, each with a second line in 13 px. Pressing the chosen one again takes the choice back.
- A side panel, such as History, is 560 px wide and as tall as the window, at its right edge, with 18 px corners at the left. Its head has 16 px 16 px 12 px 24 px inside and a line below it, its content 8 px 24 px 24 px.

### Messages

- A message lies at the bottom in the middle, 24 px from the edge (80 px on the phone), at most 560 px wide, 640 px with two actions. It has the text color with the page's color on it, 14 px corners, 6 px 8 px 6 px 18 px inside, 6 px between its parts and the floating shadow. It rises 8 px within 0.2 s.
- The key for Undo stands behind it in 12.5 px at 75%, not on the phone.
- Its actions are underlined in weight 650, at least 40 px tall with 10 px at each side. Their focus outline has the message's own text color.
- On the phone, it has 14 px at the left, 2 px between its parts and 8 px at each side of an action.
- With two actions it has 8 px 8 px 8 px 18 px inside. On the phone it has 8 px 48 px 8 px 18 px, the button that closes it stands in the top right corner, and the actions stand below the text, 14 px apart.
- It keeps clear of what is docked below it: on the phone it stands 12 px from the edge on the page of a Graduated Idea, and on the Village 50 px, or above the timeline with 158 px on the desktop and 166 px on the phone.
- What failed stands where it was started: on the surface color with a 1.5 px outline in the error color, 12 px corners and 10 px 14 px inside, with its icon in the error color. A warning looks the same in rust. In a confirmation it has 12 px 14 px inside, and its heading is rust too. On a page, 4 px stand above such a box and 10 px below.
- Quoted text, such as what someone wrote before a save failed, has a 3 px line at its left and 8 px 14 px inside, and keeps its line breaks.

### Rows, panels and tags

- A row to choose from in a search inside a form has 9 px 10 px inside, 12 px corners and the hover color under the pointer. With a Building drawing it is at least 48 px tall with 6 px 10 px 6 px 8 px inside, and 12 px between the drawing and the text; in the search on a Problem it keeps the 9 px 10 px. One that can't be chosen is muted, its drawing grey at 60%.
- The rows of a search inside a form stand 2 px apart and scroll above 282 px. In the merge view they scroll above 340 px and fade out over the last 36 px. A list in a dialog scrolls above 300 px or 40% of the window's height, and fades out over its last 44 px to show that there is more.
- An Idea in the list has 6 px 12 px inside (5 px 4 px on the phone), 14 px corners, 14 px between its drawing and the text, and the surface color under the pointer. Its second line is 14 px and muted; the mark "new" behind its Title is 13 px in weight 600 and primary, 7 px after it. A Problem in the list is at least 58 px tall, with 8 px 12 px inside, 14 px corners and the hover color.
- A related Idea is at least 52 px tall with 7 px 8 px inside, 12 px corners and the hover color.
- While something loads, shapes of the hover color with 12 px corners stand in its place and fade to 45% within 1.4 s and back within another 1.4 s.
- The card that leads a page, or stands in place of its content, is at least 270 px tall with 24 px corners (22 px on the phone, as tall as its content) and a title of 28 px (21 px on the phone). When it only says something, it has 44 px 32 px inside (24 px 20 px on the phone), and its button stands 16 px below the text.
- When it shows a drawing, that stands on the building panel color at the left, 392 px wide, with Buildings of 128 px. The text has 20 px 32 px 56 px inside. On the phone the drawing lies above the text, with Buildings of 52 px beside their stage.
- Where there is nothing, one muted sentence and the way on stand 12 px apart, with 28 px 16 px inside.
- An open Proposal on an Idea's page stands on the surface color with a 1.5 px outline in primary, 20 px corners and 20 px 24 px inside. An Idea with a Refuted Assumption has the same outline in rust, with 16 px 20 px inside. Once that is no longer what the Idea needs, it is one line in rust with "Show". Their headings are 15 px, the Proposal's in weight 650, the warning's in 700. Added words have the primary tint and a 2 px underline in primary.
- A note beside the content, such as why an Idea can't be changed, has the hover color, 12 px corners and 12 px 14 px inside.
- A document, such as the Hand-off Brief, is at most 70 characters wide, with 10 px between its parts. Its headings are 21 and 17 px in weight 650, further ones 16 px in 600, and stand 4 px above their text. Code is 14 px on the inset color, with 16 px inside. Shortened, it fades out over its last 56 px.
- What an Agent changed since the last visit has the word "new" beside it, 13 px in weight 600 and primary.
- A tag is 13 px and muted, 5 px after its icon of 15 px. Blocking and Refuted have weight 600, Refuted in rust and Blocking with a rust icon. A tag that names a Link has weight 600, the primary tint, 8 px corners and 3 px 9 px inside.
- What lies on the Village has the surface color, 16 px corners and the floating shadow; the card of a Building has 20 px corners.
- The Village's buttons are icon buttons in the text color with 4 px around them, one below the other, 24 px from the right and 20 px from the bottom. On the phone they are a row with 2 px around it, 12 px from the right and 10 px from the top; up to 350 px they are 36 px wide and 8 px from the right. In a window from 480 px wide and up to 520 px high they are a column 10 px from the top left corner. The browser's own tooltip names them.
- What the Village says in place of its scene, such as that it could not be loaded, stands on a surface at most 440 px wide with 24 px corners, 28 px 32 px inside and the floating shadow, 16% of the window's height and at most 120 px below the header. Its title is 28 px in weight 700, also on the phone. 12 px stand between its parts and 18 px above its button.
- The name beside the pointer on a Building has the text color with the page's color on it, 10 px corners, 7 px 12 px inside and is at most 260 px wide. Its text is 14 px with a line height of 1.35, the Title in weight 600.
- The card of a Building is 320 px wide, 24 px from the right and 16 px below the header, with 18 px 20 px 20 px inside and 8 px between its lines. Its Title is 20 px in weight 700, its lines have a line height of 1.4, and the reason is in weight 600 in primary, a Refuted Assumption in rust, behind a pin of 14 px. On the phone it stands 10 px from the bottom and the sides with a Title of 19 px. In a window up to 520 px high its Title is 18 px, and from 480 px wide it stands 10 px from the top right corner, 280 px wide.
- The pin on a Building is 22 px wide and 27.5 px high, 16 px and 20 px on a canvas narrower than 700 px, in primary with an outline in the surface color and an eye in the color of text on primary. A ring in the text color lies around the selected Building.
- A sign in the Village has 7 px corners and 3 px 9 px inside, stands on the surface color at 28% and is at most 200 px wide. Its name is 13 px in weight 600 with a line height of 20 px, at 72% and shortened with "…". Solid, it has the full surface color, the floating shadow and the whole name, at most 280 px wide; one that opens a Problem is underlined in primary. A small sign is 24 px wide and high, on the surface color at 45%, with a signpost of 16 px. On the phone a sign is at most 132 px wide with 2 px 7 px inside, and its name is 12 px.
- A note on the Village stands 24 px from the left and 16 px below the header, at most 460 px wide, with 14 px corners, 8 px 10 px 8 px 16 px inside and a line height of 1.35. On the phone it stands 62 px below the header and 10 px from the sides.

### Closed rows

- The rows of one record stand on one surface with 20 px corners and 4 px 24 px inside (2 px 18 px on the phone), with a 1 px line between them that ends where the text does.
- A row is at least 56 px tall. Its name has weight 600 and is 116 px wide (100 px on the phone), so that the summaries line up 16 px beside it (10 px on the phone). The summary is muted and stays on one line. The arrow at the end is muted and turns when the row opens. What opens has 18 px below it.
- The entries of an opened row, such as its Questions, have 12 px above and below, with a 1 px line between them. What an entry is about has weight 600, and the text below it follows without a space. Its icon button hangs 8 px over the row's edge, so that its icon stands near the edge. The "Add …" line stands below the entries, for Notes above them.
- What still needs something comes first: open Questions before answered ones and Blocking ones before the others, Refuted Assumptions before Untested and Confirmed ones.
- In the History, a day is 13 px in weight 550 and muted, 18 px above and 4 px below. A change is one line with 8 px above and below, its text 18 px from the left and who made it at the end in 13 px, muted. Only a change that says more than its line has the "›" at the left and opens; what it says is muted.

### Header

- From left to right: Alexandria, the links Ideas, Problems, Proposals and Village, then at the right edge "Capture", the switch between light and dark mode and the Account.
- It is as wide as the content, with 10 px above and below, and no line under it. Links have 9 px 14 px inside, 2 px between them, weight 550 and are muted; the current one has the text color. Under the pointer they have the hover color and the text color.
- On the phone it has 8 px 8 px 8 px 16 px inside. The Account's button becomes a menu that holds the links as well as logging out, and "Capture" is a 40 px icon button in the text color with the page's color on it.

### Screens outside the app

- The name Alexandria stands 28 px from the top (16 px on the phone). The title is 30 px in weight 700 (25 px on the phone), line height 1.2 and set tighter by 0.01em. The message is at most 560 px wide and has 40 px above and below (28 px on the phone), 16 px between its parts and 24 px above its buttons.
- Why someone is here stands on the primary tint with 12 px corners, 12 px 14 px inside and a 20 px icon in primary, 10 px before the text. What deserves a second look has a 1.5 px outline in rust instead of the tint, and what failed one in the error color; only the icon takes that color too. What only informs is muted and has neither.
- A value to copy stands in a box with a 1 px line, 12 px corners and 12 px 12 px 12 px 16 px inside: its label in 13.3 px, muted, above the value. A number is 22 px in weight 700, an address 17 px in weight 600.
- What goes on has a turning circle of 18 px before it, 12 px away: 2 px wide, in the line color with a quarter in primary.
- The street has a line of 3 px, and 14 px between the Buildings. On the phone they are drawn at 55% with 4 px between them, and the street starts 30 px left of the window.

The consent screen has a layout of its own, which is no rule for other screens:

- It has the card with the question and the answer at the left, 400 px wide with 24 px corners, 28 px inside and the floating shadow. What the Agent can do stands 56 px beside it. Up to 1100 px, the card is 310 px wide with 22 px inside, and 32 px stand between the two.
- Where the Agent comes from and the Account are 19 px in weight 650, line height 1.3, under a muted name of 14 px. Of the address, only the main domain has that weight; the rest is muted in weight 400. A very long name of an Agent is a title of 21 px.
- A warning beside the buttons is text in rust and weight 550 with a 20 px icon and no outline. With a very long name, the card stands tighter on the desktop, so that both buttons stay on the screen: 12 px between its two halves, 14 px and 8 px between their parts.
- The headings of the rows are 21 px in weight 700 (18 px on the phone).
- What the Agent can do is a row with a 1 px line above and 12 px above and below (9 px on the phone): Buildings on a panel of 184 × 76 px with 12 px corners (96 × 52 px on the phone, 104 × 56 px up to 1100 px), then a name in weight 600 above 15 px of muted text. What stays with the person has a 1 px line around the panel instead of its color. A Building that isn't there yet is drawn in muted dashed lines, 1.8 wide, without its door and windows.
- The answer's buttons are as wide as the card, one below the other. On the phone they share the width of a bar at the bottom edge, on the page color with 12 px 16 px inside and a 1 px line above. The bar scrolls with the page once it takes up more than 40% of the height, and in a window up to 520 px high.

## Motion & Micro-interaction

Motion only shows what an action changed, such as a Building growing after a move. It respects reduced motion. A Building grows from 55% of its height within 0.5 s. What was just laid, such as a brick, drops 14 px within 0.28 s.

The Village can replay how it grew, only when someone starts it or drags the timeline.

## Voice & Content Strategy

- Use the terms of `GLOSSARY.md`.
- Buttons name their result ("Move to Shaped", "Save answer"). "…" marks only final actions that ask first, such as "Delete …".
- Ideas are captured, Problems are added.
- When something is carried over, say both what goes along and what stays behind.

## Components

- **Forms:** No form is open until someone asks for it. It opens where its result will stand, and an unfinished text is kept. Capturing is the exception: closing the form discards the text, and "Capture" always opens empty. Adding a Problem is an exception too: closing the form discards the text.
- **Undo and confirmation:** Changes happen at once and offer Undo wherever the app can take them back. Final ones, such as deleting, graduating and rejecting a Proposal, ask first and say that they are final. A message closes when its Idea is left. Capturing has no Undo. Its message offers "Open the Idea" and "Capture another".
- **Confirmation:** A final action names in its confirmation what it changes for good, including side effects elsewhere, such as Proposals that turn stale. The button that confirms says "for good".
- **Warnings before a decision:** What deserves a second look stands beside the action in rust, with a link to each point. It is never a gate: nothing has to be resolved or ticked, and going on accepts it.
- **Deleting what is still in use:** "Delete …" is always there. While something is still linked, its dialog lists what is linked and leads to it, and has no button to delete.
- **Choosing Ideas:** Search comes first and is ready to type in. Below it stand the likely Ideas with the reason for each. Ideas that can't be chosen appear in the search results, greyed out and with the reason.
- **Short tasks from anywhere:** A short task that can start on any screen, such as capturing, opens as a sheet over the current screen, on desktop as a dialog. Only Cancel, Escape or Back closes it, never a tap beside it. Afterwards the person is back where they were.
- **Capture and add:** "Capture" opens the form for an Idea with one press. The arrow beside it opens a menu with everything that can be started from any screen, such as "Add a Problem".
- **Required and optional:** Required parts are visible together, and the top of the form says which ones are still missing. Everything optional waits behind one "Add more" line.
- **Choosing one of a few:** Up to about five options are buttons that are all visible. Nothing is preselected when the choice is required.
- **Related Ideas:** While someone writes a new Idea, up to three related Ideas are listed openly in the form. When several are captured in a row, the last two are listed below them. The whole row opens the Idea over the form, where it can be read and linked, and a linked row names its Link. They never block saving.
- **Something new inside a form:** When a search inside a form finds nothing that fits, its last row offers to add what was typed. The new form takes the place of the search, and going back keeps the text.
- **Lists of decisions:** An overview such as Proposals only leads to the place where the decision is made. It has no decision forms of its own.
- **Merged originals:** They are left out of counts and Building rows. Where they still have an effect, such as keeping a Problem from being deleted, one line names them.
- **Sections:** Parts of an Idea are closed rows with a one-line summary. The ones that need something start open, and so does the Hand-off Brief of a Ready Idea. History always opens in its own panel.
- **Documents:** A longer text made to be taken along, such as the Hand-off Brief, is shown formatted and shortened, with "Show all". Copying always takes the whole text as Markdown, and the raw Markdown is one step away. Images appear as links and HTML as plain text.
- **Signs in the Village:** Neighbourhood names are see-through and turn solid on hover or the first tap. A sign never covers a Building or a pin: it moves to another side, shrinks to a small sign that shows the name when pressed, or stays hidden.
- **Marker:** A green pin stands on a Building whose Idea needs the person. The reason is in its card, and there is no count.
- **Granting access:** Say what is allowed and also what stays with the person. Name anything final.
- **Unverified names:** A name that someone outside chose is marked as unchecked. Beside it stands what can be checked, such as the address, with its main domain in bold. If the two don't fit, a rust warning stands beside the action. It never blocks.

## Unique Idea

An Idea is drawn as the Building it is now, with its next form as a dashed outline beside it. It is large only where the Idea moves on, with the stage next to it as text. In lists it is small and stands alone; screen readers still get the stage.

Only the walls and the foliage take the color of the Idea Type; the other parts have the building colors above. A dashed outline is 1.6 wide on a drawing 120 wide, with dashes of 4 and gaps of 3, and has no windows. A Shelved or merged Building is grey at 60%. A Building is 40 px wide in a list, and 30 px in a search, in a dialog's list and in a Problem's row. While Ideas are merged, it is 34 px in the search and in the confirmation.

While an Idea is captured, its Spark is laid brick by brick: each of the three required parts turns one dashed brick solid. The bricks are grey until the Idea Type gives them its color. For Other, the parts form the tree.

When Ideas are merged, their Buildings stand as they are now, and the new Spark is a dashed Brick. After the Merge the Brick is solid and the merged Buildings turn grey.

The Graduation Link is the address of the Building: its host stands on a plate below the drawing, on the dashed outline before graduating and on the finished Building afterwards. Lists show it as text. The plate has the text color with the page's color on it, 8 px corners, 3 px 10 px inside and 13 px text in weight 600. A host that is too long is cut at its start. While there is no link, the plate is only outlined in the field line color, with muted text.

A Problem is a street: its Ideas stand along it as Buildings, the furthest first, and an empty street shows a dashed Brick. While a Problem is added, the Title makes the street sign and the statement lays the ground.

What an Agent may do is shown on Buildings, before and after: a dashed Brick turns solid, a Construction Site becomes a hut, a house becomes a mansion. What it can't do has no green ground behind it.

Before someone is logged in, Buildings are invented. They never show real Ideas or how many there are.
