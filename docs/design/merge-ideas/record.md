# Record: Merge Ideas

The approved goals are in [brief.md](brief.md), the design is in [prototype.html](prototype.html), and the rules every screen shares are in [DESIGN.md](../../../DESIGN.md). It extends the design of [Mature an Idea](../mature-an-idea/record.md).

## Why this one won

Three prototypes with the same content, look and behavior were compared:

- **A, side by side (chosen):** the Ideas on the left, each with what goes along and what stays behind. The new Spark is a card on the right that stays in view.
- **B, the table:** one column for each Idea and a last one for the new Spark, which is also the form.
- **C, the new Idea's page:** the page the Spark will have, already filled with what it inherits.

The user's words: "I love option A. … It was a close one between option A and C, but I decided for option A because it separates the concern. It has a separate view for merging and comparing." The layout of B wasn't what they had in mind. Nothing was borrowed from B or C.

## Decisions along the way

- **One merge view:** a Merge by hand and a Merge Proposal share it. They differ only in who filled it in.
- **Where a Proposal is decided:** in the "Needs you" card on desktop, and in the merge view everywhere. The Idea page and the phone lead there, because one Idea is a poor place to judge several.
- **Proposals page:** it stays in the navigation as a plain list without forms. A Merge opens the merge view, a new Core Statement opens its Idea.
- **Starting by hand:** only from an Idea, also from a Shelved one. The list of Ideas gets no selection mode.
- **Likely Ideas:** those that share a Problem come first, then those linked as Alternative To, each with its reason. This uses only data the app already has.
- **Filling in:** the Title starts empty, because the merged Ideas keep theirs. The Core Statement starts empty too, with "Use this text" at each Idea. The Idea Type is filled in only if all Ideas share one.
- **An almost right Proposal:** "Edit first" changes only the Title and the Core Statement, as the backend allows. "Merge these yourself" copies everything into a Merge by hand. The Proposal stays open until that Merge makes it stale.
- **Final step:** a Merge can't be undone, so the confirmation names the Ideas that are frozen and the other Proposals that turn stale.
- **Afterwards:** the merge view leads to the new Idea. The card on the start page shows the new Spark in place of the decision, so "Next" goes on from there.
- **Merged From:** it stands at the top of the new Idea for good and is left out of its Links.

## States

| State                      | When it occurs                                                    | What it shows                                                                         |
| -------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Loading                    | The Ideas or Proposals are being fetched                          | Grey placeholders                                                                     |
| Not loaded                 | The backend can't be reached                                      | One message and "Try again"                                                           |
| Partly loaded              | Only the Proposals fail                                           | The Proposals page and a proposed Merge say so. A Merge by hand still works           |
| No Proposals               | Nothing waits for a decision                                      | A sentence that says so                                                               |
| Fewer than two Ideas       | A Merge by hand was just started                                  | The picker, ready to type in. "Merge Ideas …" explains what is missing                |
| No result                  | The search matches no Idea                                        | A message                                                                             |
| Can't be merged            | The search finds an Other, Graduated or merged Idea               | The Idea in grey with the reason                                                      |
| Title taken                | Another Idea or a merged one has it, also if only found on saving | The reason at the Title field. A Proposal stays open                                  |
| Saving                     | The Merge takes long                                              | "Merging …"; a second press does nothing                                              |
| Not saved, logged out      | The Merge fails                                                   | The reason above the buttons; everything typed stays                                  |
| Changed, by hand           | An Idea changed since the view was opened                         | What changed and "Load the new version"; everything typed stays                       |
| Changed, Proposal          | The same, found when "Approve Merge …" is pressed                 | What changed, with the numbers updated. The next press opens the confirmation         |
| Proposal stale             | Another change overtook it                                        | Why, what the person had typed, and a Merge of their own with the Ideas that are left |
| Idea no longer mergeable   | It was merged or graduated while it was part of a draft           | It leaves the draft, and the view names it                                            |
| Unfinished Merge           | A Merge by hand was left                                          | A line with "Continue" on every Idea in it                                            |
| Very long text, many Ideas | Titles of 60 characters, six Ideas                                | Titles wrap, the Ideas scroll while the new Spark stays in view                       |

First use can't occur, because a Merge starts from an Idea. Missing permission can't occur either: every Account may change everything.

## Controls

| Control                                 | What it does                                                                                             | When it fails or is undone                                    |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Merge with other Ideas, in the "…" menu | Opens the merge view with this Idea. With a draft it says "Continue the Merge"                           |                                                               |
| Search Ideas to merge                   | Finds Ideas by Title and Core Statement. Enter adds the marked one, the arrow keys move through the list | Escape clears the search                                      |
| × at an Idea                            | Leaves it out of the Merge                                                                               | Add it again                                                  |
| Use this text                           | Takes over the Core Statement of an Idea                                                                 | Undo, if it replaced a text                                   |
| Merge 2 Ideas …, Approve Merge …        | Checks the fields and opens the confirmation                                                             | Missing or wrong fields are explained in place                |
| Merge for good, Approve for good        | Merges                                                                                                   | Final                                                         |
| Edit first                              | Opens the Title and the Core Statement                                                                   | Cancel brings back the proposed text and offers Undo          |
| Merge these yourself                    | Copies the Proposal, with any edits, into a Merge by hand                                                | The Proposal stays open                                       |
| Reject …                                | Asks for an optional reason, then rejects                                                                | Final                                                         |
| Cancel, in a Merge by hand              | Discards the draft and goes back                                                                         | Undo. Leaving by a link or the browser's Back keeps the draft |

## Open findings

Three detailed reviews by independent reviewers led to three rounds of fixes, and the last reviewer confirmed 28 of 30 findings as fixed. The changes after that were only tested by their author: one filled button on an Idea with a Proposal, neutral "shared by" marks, "Already in this Merge" in the search, the card going on with the announced entry after a rejection, the grey Building on a merged Idea, and the Proposals list without lines.

**Still open, all Minor**

1. The navigation marks the current page only by a darker text color, and the phone menu doesn't mark it. This belongs to the look of the first run.
2. The type Physical Product is green like the buttons. A swatch always has the name beside it. This also belongs to the first run.
3. A reason typed for a rejection isn't mentioned in the confirmation of another Merge that makes that Proposal stale. The Proposal's own page shows it.
   Nor does anything lead back to a text edited on a Proposal that turned stale after it was left (accepted in #511).
4. The Ideas in the merge view have a line between them, although `DESIGN.md` wants lists without borders. Each one is a block of several lines, and the line shows where it ends.
5. The start page doesn't mention an unfinished Merge. The Ideas in it do.

**Unverified:** a real screen reader, a real phone with its keyboard, text-only enlargement, and whether a draft survives a page reload, because the Prototype keeps nothing.

## For the implementer

This Prototype shows look and behavior; its code is throwaway.

- Nothing here needs a backend change. The likely Ideas, what goes along, what stays behind and the Proposals that turn stale can all be derived from the Ideas and the open Proposals.
- A Merge by hand sends the version of every Idea, so the backend refuses it when one has changed. Approving a Proposal sends no versions and merges the Ideas as they are. "Approve Merge …" therefore fetches the Ideas again and compares them with the ones shown. A change made while the confirmation is open still goes through unnoticed; closing that gap would need a backend change.
- Drafts have to outlive the page they were written on, also when their Proposal turns stale.
- This Prototype contains the start page and the Idea page of the first run with small changes: "Merged from" at the top of an Idea, the filled button on an Idea with an open Proposal, and entries in "Needs you" that open the merge view. Where the two differ, this one counts.

## Departures from the prototype

| Screen                   | Part                         | Measure | Prototype                     | App                                  | Where      | Why                                                                                 |
| ------------------------ | ---------------------------- | ------- | ----------------------------- | ------------------------------------ | ---------- | ----------------------------------------------------------------------------------- |
| merge-with-two-ideas     | "Enter" in the search        | opacity | 75%                           | 100%                                 | everywhere | At 75% its contrast fails the accessibility scan                                    |
| merge-with-two-ideas     | Name of "Use this text"      | wording | Use the Core Statement of “…” | Use this text: Core Statement of “…” | everywhere | Only screen readers hear it. It contains the words on the button, for voice control |
| merge-proposal-overtaken | Reason typed for a rejection | shown   | no                            | yes                                  | everywhere | Nothing typed is lost (#511)                                                        |
