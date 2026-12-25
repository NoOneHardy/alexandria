---
version: alpha
name: Alexandria
colors:
  primary: '#0F6B45'
  primary-hover: '#0B5035'
  primary-tint: '#E0F1E8'
  on-primary: '#FFFFFF'
  background: '#F3F5F3'
  surface: '#FFFFFF'
  text: '#171A18'
  text-muted: '#58605A'
  line: '#DFE4E0'
  field-line: '#858D87'
  warning: '#A14A12'
  error: '#B3261E'
  building-panel: '#E6EFE9'
  type-software: '#3F7FAE'
  type-physical-product: '#2F8A63'
  type-business: '#A86F14'
  type-creative-work: '#B05C80'
  type-other: '#6D8450'
  dark-primary: '#6FD3A2'
  dark-primary-hover: '#93E2BB'
  dark-primary-tint: '#1E3A2D'
  dark-on-primary: '#0C1A13'
  dark-background: '#121212'
  dark-surface: '#1F1F1F'
  dark-text: '#EDEDED'
  dark-text-muted: '#A8A8A8'
  dark-line: '#383838'
  dark-field-line: '#7A7A7A'
  dark-warning: '#F0A875'
  dark-error: '#FF9D94'
  dark-building-panel: '#292929'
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
    lineHeight: 1.3
  supporting:
    fontFamily: Figtree
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
rounded:
  control: 12px
  section: 20px
  lead: 24px
spacing:
  page: 24px
  page-phone: 16px
components:
  button-primary:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.on-primary}'
    rounded: '{rounded.control}'
    padding: 8px 16px
  button-primary-hover:
    backgroundColor: '{colors.primary-hover}'
  button:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.text}'
    rounded: '{rounded.control}'
    padding: 8px 16px
  requirement:
    backgroundColor: '{colors.primary-tint}'
    textColor: '{colors.primary-hover}'
    rounded: '{rounded.control}'
  lead:
    backgroundColor: '{colors.surface}'
    rounded: '{rounded.lead}'
  sections:
    backgroundColor: '{colors.surface}'
    rounded: '{rounded.section}'
---

> This file describes the redesign. Until it is implemented, `docs/design.md` describes the running app.

## Overview

Alexandria feels friendly, steady and hopeful. A screen shows what needs the person now. Everything else is one step away.

## Colors

- The page is pale grey-green with white surfaces. In dark mode it is near-black with neutral grey surfaces, without a tint.
- A filled green button marks the next action: one per screen, plus one in an open form. Plain green is for what waits for a decision, links, checks and "new".
- Rust is for Refuted and other warnings, red for errors and deleting. An icon or a word always goes with the color.
- Software is blue, Physical Product green, Business amber, Creative Work pink and Other olive. These colors appear only in Building drawings and in a small swatch next to the type's name, never on text or buttons.
- In dark mode the Village stands in evening light with lit windows. Shelved Buildings stay dark.

## Typography

Figtree is the only typeface, regular for reading and semibold for what someone scans for. Screen titles are 28 to 34 px (21 to 27 px on the phone), main text is 16 px, supporting text 13 to 15 px.

## Layout

- Content is at most 1240 px wide.
- The Village is the one screen without the 1240 px limit: its scene fills everything below the header, and controls lie on it as small raised surfaces.
- What needs a decision comes first, with its action right there.
- Groups are buttons with counts above the list, so nobody scrolls past one group to reach another. On the phone they are a menu with the same counts. Two groups that fit side by side stay buttons on the phone.
- A decision about several Ideas gets a view of its own: the Ideas on the left, the result on the right in the only raised card, with the action in it. On the phone the action stays at the bottom edge.
- Once an Idea is Graduated, its page leads with what went along: the link and the Hand-off Brief in the raised card. The Idea as it is now stands beside it as closed rows, on the phone below it.
- Screens outside the app, such as logging in, have no header, only the name Alexandria. They show one message and at most one filled button, centred above a street of Buildings.

## Elevation & Depth

Only the most important surface has a soft shadow. Lists have neither cards nor borders. In a list with the opened item beside it, the opened row is outlined.

## Shapes

Main surfaces have 20 to 24 px corners, buttons and fields 12 px.

## Motion & Micro-interaction

Motion only shows what an action changed, such as a Building growing after a move. It respects reduced motion.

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
- **Header:** "Capture" opens the form for an Idea with one press. The arrow beside it opens a menu with everything that can be started from any screen, such as "Add a Problem".
- **Required and optional:** Required parts are visible together, and the top of the form says which ones are still missing. Everything optional waits behind one "Add more" line.
- **Choosing one of a few:** Up to about five options are buttons that are all visible. Nothing is preselected when the choice is required.
- **Related Ideas:** While someone writes a new Idea, up to three related Ideas are listed openly in the form. When several are captured in a row, the last two are listed below them. The whole row opens the Idea over the form, where it can be read and linked, and a linked row names its Link. They never block saving.
- **Something new inside a form:** When a search inside a form finds nothing that fits, its last row offers to add what was typed. The new form takes the place of the search, and going back keeps the text.
- **Lists of decisions:** An overview such as Proposals only leads to the place where the decision is made. It has no decision forms of its own.
- **Merged originals:** They are left out of counts and Building rows. Where they still have an effect, such as keeping a Problem from being deleted, one line names them.
- **Sections:** Parts of an Idea are closed rows with a one-line summary. The ones that need something start open. History always opens in its own panel.
- **Documents:** A longer text made to be taken along, such as the Hand-off Brief, is shown formatted and shortened, with "Show all". Copying always takes the whole text as Markdown, and the raw Markdown is one step away. Images appear as links and HTML as plain text.
- **Signs in the Village:** Neighbourhood names are see-through and turn solid on hover or the first tap. A sign never covers a Building or a pin: it moves to another side, shrinks to a small sign that shows the name when pressed, or stays hidden.
- **Marker:** A green pin stands on a Building whose Idea needs the person. The reason is in its card, and there is no count.
- **Granting access:** Say what is allowed and also what stays with the person. Name anything final.
- **Unverified names:** A name that someone outside chose is marked as unchecked. Beside it stands what can be checked, such as the address, with its main domain in bold. If the two don't fit, a rust warning stands beside the action. It never blocks.

## Unique Idea

An Idea is drawn as the Building it is now, with its next form as a dashed outline beside it. It is large only where the Idea moves on, with the stage next to it as text. In lists it is small and stands alone; screen readers still get the stage.

While an Idea is captured, its Spark is laid brick by brick: each of the three required parts turns one dashed brick solid. The bricks are grey until the Idea Type gives them its color. For Other, the parts form the tree.

When Ideas are merged, their Buildings stand as they are now, and the new Spark is a dashed Brick. After the Merge the Brick is solid and the merged Buildings turn grey.

The Graduation Link is the address of the Building: its host stands on a plate below the drawing, on the dashed outline before graduating and on the finished Building afterwards. Lists show it as text.

A Problem is a street: its Ideas stand along it as Buildings, the furthest first, and an empty street shows a dashed Brick. While a Problem is added, the Title makes the street sign and the statement lays the ground.

What an Agent may do is shown on Buildings, before and after: a dashed Brick turns solid, a Construction Site becomes a hut, a house becomes a mansion. What it can't do has no green ground behind it.

Before someone is logged in, Buildings are invented. They never show real Ideas or how many there are.
