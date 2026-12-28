# Record: Graduate an Idea

The approved goals are in [brief.md](brief.md), the design is in [prototype.html](prototype.html), and the rules every screen shares are in [DESIGN.md](../../../DESIGN.md). It extends the designs of [Mature an Idea](../mature-an-idea/record.md) and [Merge Ideas](../merge-ideas/record.md).

## Why this one won

Three prototypes with the same content and look were compared:

- **A, the address:** the Idea's page stays as it is. The link is the address of the dashed Building, and the Hand-off Brief is a plain section.
- **B, goes along or stays here:** a view of its own sorts the parts of the Idea by where they end up. After Graduation the page has two halves, what went along and the Idea as it is now.
- **C, the document with one blank:** the Hand-off Brief is the page, and filling in its last section Graduates the Idea.

The chosen design is **A until Graduation and B afterwards**. The user's words: "I like design A before the graduation, or until the graduation better, because it is simpler, it is cleaner, and it doesn't introduce a new page showing the exact same stuff than the idea detail page. … After the graduation, the focus lies on the brief and the additional information is next to the brief in design B, and I can look at it if I want, but my focus automatically shifts to the brief." The address of A stays on the Building after Graduation. Nothing was taken from C.

## Decisions along the way

- **Graduating in the card:** pasting the link is enough. The Hand-off Brief isn't needed for the decision, so the card only links to it.
- **Loose ends:** a warning beside the link field, with a link to each point. Nothing has to be resolved or ticked. The confirmation repeats them in one line under its title.
- **The link field stands open.** `DESIGN.md` says that no form is open until someone asks for it. This field departs from that on purpose, because it is the decision itself. The user kept the field and left the rule as it is.
- **Closed rows on a Ready Idea:** Questions and Assumptions start closed even with something loose in them, because the warning lists the same points and leads there.
- **An open Core Statement Proposal on a Graduated Idea** is one line that opens when pressed, so the link and the Hand-off Brief stay in view. It says that the Hand-off Brief stays as it was. The "Needs you" card shows the Proposal in full.
- **A link without "https://"**, such as "github.com/…", gets it added. The confirmation shows the full link before anything is final.
- **A long address** on the Building is shortened at the front, so the part that names the site stays readable.
- **An Agent's Hand-off Brief comes first**, with the generated one a switch away.
- **A wrong link** can't be corrected after Graduation. That is left for a later feature.

## States

| State                        | When it occurs                                          | What it shows                                                                                  |
| ---------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Loading                      | The Ideas are being fetched                             | Grey placeholders                                                                              |
| Not loaded                   | The backend can't be reached                            | One message and "Try again"                                                                    |
| Partly loaded                | Only the Proposals fail                                 | The start page says that Ideas with a Proposal are not marked                                  |
| First use                    | There are no Ideas yet                                  | An invitation to capture the first Idea                                                        |
| Nothing needs you            | No Idea waits for a decision                            | A sentence that says so                                                                        |
| Nothing loose                | A Ready Idea has no loose ends                          | The link field and what stays behind, without a warning                                        |
| Something loose              | Open Proposal, unanswered Question, Refuted or Untested | "Worth a second look" with each point                                                          |
| Link missing or wrong        | "Graduate …" is pressed                                 | The reason at the field                                                                        |
| Merge Proposal turns stale   | The Idea is part of an open one                         | The confirmation names it                                                                      |
| Saving                       | Graduating takes long                                   | "Graduating …"; a second press does nothing                                                    |
| Not saved, logged out        | Graduating fails                                        | The reason right under the link field; the link stays                                          |
| Changed by an Agent          | The Idea changed since it was opened                    | What changed and "Load the new version"; the link stays, and a new Question is listed first    |
| Saved, but not updated       | The page can't be refreshed after a change              | A message with "Load again"                                                                    |
| Proposal overtaken           | Another change decided it first                         | Why it can no longer be decided                                                                |
| Graduated, from the card     | Right after confirming                                  | The card shows the grown Building, the link, "Copy as Markdown" and "Open the Idea"            |
| Graduated, from the Idea     | Right after confirming                                  | The Building grows, and a message offers the next Idea, on the desktop also "Copy as Markdown" |
| Changed since Graduation     | Something in the Hand-off Brief changed on the Idea     | A line that names what changed and leads to the History                                        |
| Long Hand-off Brief          | It doesn't fit the preview                              | "Show all, about … words". Opened, "Copy as Markdown" and "Show less" stay at the bottom edge  |
| Copying blocked              | The browser refuses it                                  | The Markdown, selected and ready to copy by hand                                               |
| Images and HTML in the Brief | An Agent's version contains them                        | Images as links, HTML as plain text, so nothing is loaded from another site                    |

Missing permission can't occur, because every Account may change everything.

## Controls

| Control                              | What it does                                                                                        | When it fails or is undone                        |
| ------------------------------------ | --------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Link to where the work continues     | Takes the link and shows its host as the address of the next Building. Card and Idea share the text | A typed link is kept when the page is left        |
| Graduate …                           | Checks the link and opens the confirmation                                                          | A missing or wrong link is explained at the field |
| Graduate for good                    | Graduates. It ignores presses in the first half second, so a double press can't confirm             | Final                                             |
| Not yet                              | Closes the confirmation                                                                             | The link stays                                    |
| Points under "Worth a second look"   | Lead to the Proposal, the Questions or the Assumptions                                              |                                                   |
| Hand-off Brief, in the card          | Opens the Idea at its Hand-off Brief                                                                |                                                   |
| Copy as Markdown                     | Copies the whole version shown, even if it is shortened                                             | The Markdown is shown and selected                |
| Show the Markdown, Show it formatted | Switches between raw and formatted text                                                             |                                                   |
| Show all, Show less                  | Opens and shortens the Hand-off Brief                                                               |                                                   |
| By …, Generated                      | Switches between the Agent's version and the generated one                                          |                                                   |
| Search                               | Also finds a Graduated Idea by its link                                                             |                                                   |

## Open findings

Three detailed reviews by independent reviewers found nothing Blocking. Their Major findings are fixed. The changes after the third review were only tested by their author: the place of the error message, the line about the Hand-off Brief on a Proposal, the message at the bottom edge on the phone, the Building growing on the Idea's page, and how a long link breaks. All three reviewers reported that some of the user's remarks on earlier versions were visible to them, so they weren't fully independent.

**Still open, all Minor**

1. The preview of a generated Hand-off Brief starts with the Core Statement, the Idea Type and the Scale, which the page already shows. Two reviewers would start with something new.
2. After Graduation the host stands on the Building and again in the link beside it. The user chose to keep the address.
3. On the phone, "Show the Markdown" is hidden while a long Hand-off Brief is open. "Show less" brings it back.
4. On the phone with doubled text size, the buttons of the "Needs you" card overlap. This was simulated.
5. On short phones, the message after Graduation can still cover the first lines of the Hand-off Brief until it is closed.
6. The type Physical Product is green like the buttons. This belongs to the look of the first run.

**Unverified:** a real screen reader, a real phone with its keyboard, and whether a typed link survives a page reload, because the Prototype keeps nothing.

## Departures from the prototype

| Screen                      | Part                                          | Measure                                     | Prototype                        | App                                                          | Where      | Why                                                                                                      |
| --------------------------- | --------------------------------------------- | ------------------------------------------- | -------------------------------- | ------------------------------------------------------------ | ---------- | -------------------------------------------------------------------------------------------------------- |
| ideas-first-use             | Text                                          | wording                                     | agents                           | Agents                                                       | everywhere | The glossary's term                                                                                      |
| delete-idea                 | Delete                                        | wording                                     | Delete Idea                      | Delete for good                                              | everywhere | "for good" says that it is final, as in Merge Ideas                                                      |
| delete-idea                 | Text of the dialog                            | wording                                     | history                          | History                                                      | everywhere | The glossary's term, like Notes beside it                                                                |
| delete-idea                 | Delete                                        | width                                       | 116px                            | 147px                                                        | everywhere | The longer wording                                                                                       |
| delete-idea                 | Change nothing                                | distance from the left                      | 635px                            | 604px                                                        | desktop    | The longer wording beside it                                                                             |
| delete-idea                 | Change nothing                                | distance from the left                      | 136px                            | 105px                                                        | phone      | The longer wording beside it                                                                             |
| idea                        | Note about a Custom Building Set              | shown                                       | no                               | yes                                                          | everywhere | The page keeps saying when an Agent built one (#495). An Idea without one looks like the prototype       |
| idea-building-set-menu      | Remove the Custom Building Set …              | shown                                       | no                               | yes                                                          | everywhere | The entry that removes the Custom Building Set, chosen by the maintainer (#462)                          |
| idea-building-set-menu      | Menu                                          | width                                       | 270px                            | 300px                                                        | everywhere | Its name is longer than those of the other entries                                                       |
| idea-building-set-menu      | Menu                                          | height                                      | 237px                            | 303px                                                        | everywhere | One more entry, on two lines                                                                             |
| idea-building-set-menu      | Menu                                          | distance from the left                      | 966px                            | 936px                                                        | desktop    | Its name is longer than those of the other entries                                                       |
| idea-building-set-menu      | Menu                                          | distance from the left                      | 104px                            | 74px                                                         | phone      | Its name is longer than those of the other entries                                                       |
| idea-building-set-menu      | Note about a Custom Building Set              | shown                                       | no                               | yes                                                          | everywhere | As on the page of any Idea with one (#495)                                                               |
| idea                        | Note that an agent rewrote the Core Statement | shown                                       | yes                              | no                                                           | everywhere | It can't occur: agents only propose a Core Statement, and approving a Proposal is a person's change      |
| shelved-idea                | Boards over the Building                      | shown                                       | no                               | yes                                                          | everywhere | They tell a Shelved Building from a merged original, as in the Village (#458)                            |
| ideas                       | Boards over a Shelved Building                | shown                                       | no                               | yes                                                          | everywhere | As on the page of a Shelved Idea, wherever Ideas are drawn: without them it looks like a merged original |
| needs-you-refuted           | Heading of the decision                       | wording                                     | An Assumption is Refuted         | 2 Assumptions are Refuted                                    | everywhere | It counts them when there are several, as the page of the Idea does                                      |
| idea                        | Shapes while an Idea loads                    | layout                                      | those of the start page          | those of an Idea's page                                      | everywhere | The record asks for the shape of the page, and nothing jumps when the Idea appears                       |
| idea-answered-question-menu | Revise the answer                             | shown                                       | no                               | yes                                                          | everywhere | Without it, changing an answer means setting it aside with "Reopen" and writing it again                 |
| idea-answered-question-menu | Icon of Revise the answer                     | shown                                       | no                               | yes                                                          | everywhere | The entry's icon                                                                                         |
| idea-answered-question-menu | Menu                                          | height                                      | 198.5px                          | 240.5px                                                      | everywhere | The additional entry                                                                                     |
| idea-notes-row              | Who wrote a Note                              | wording                                     | the Agent alone                  | "You through Research Agent"                                 | everywhere | What an Agent does is attributed to its Account as well. Another Account is named instead of "You"       |
| history                     | Opened change by an Agent                     | wording                                     | the Agent alone, beside the line | also "You through Research Agent" below what the change says | everywhere | The same. A change of another Account names it, and "You" shows only one's own changes                   |
| graduated-message           | Message                                       | height                                      | 52px                             | 56px                                                         | desktop    | Every message with two actions has the height of the one after capturing                                 |
| graduated-message           | Message                                       | space above                                 | 644px                            | 640px                                                        | desktop    | Every message with two actions has the height of the one after capturing                                 |
| graduated-message           | Message                                       | space inside top                            | 16px                             | 18px                                                         | desktop    | Every message with two actions has the height of the one after capturing                                 |
| graduated-message           | Text of the message                           | height                                      | 24px                             | 32px                                                         | desktop    | Every message with two actions has the height of the one after capturing                                 |
| graduated-message           | Text of the message                           | distance from the top of the part beside it | 14px                             | 12px                                                         | desktop    | Every message with two actions has the height of the one after capturing                                 |
| graduated-message           | Text of the message                           | space inside top                            | 2px                              | 6px                                                          | desktop    | Every message with two actions has the height of the one after capturing                                 |
| graduated-message           | Next Idea                                     | distance from the top of the part beside it | 6px                              | 8px                                                          | desktop    | Every message with two actions has the height of the one after capturing                                 |
| graduated-message           | Dismiss                                       | distance from the top of the part beside it | 6px                              | 8px                                                          | desktop    | Every message with two actions has the height of the one after capturing                                 |
| graduated-message           | When it Graduated                             | wording                                     | Graduated just now               | Graduated today                                              | everywhere | Days are named the same way everywhere in the app                                                        |
| idea-not-updated            | What failed                                   | space above                                 | 12px                             | 8px                                                          | desktop    | The box stands 4px higher; approved with #563                                                            |
| idea-not-updated            | What failed                                   | space above                                 | 4px                              | 0px                                                          | phone      | The box stands 4px higher; approved with #563                                                            |
| graduate-something-loose    | Several open Proposals                        | wording                                     | an open Proposal                 | 2 open Proposals, “2 new Core Statements are proposed”       | everywhere | The prototype never shows several                                                                        |
| graduate-confirmation-loose | Several Merges that turn stale                | wording                                     | This Merge Proposal turns stale  | These 2 Merge Proposals turn stale                           | everywhere | The prototype never shows several                                                                        |

## For the implementer

This Prototype shows look and behavior; its code is throwaway.

- #478 comes first: it makes the Hand-off Brief available before Graduation. Everything else here can be derived from data the app already has.
- The backend accepts any http or https link up to 2000 characters, also `http://nas/wiki`. The field has to accept the same.
- A Hand-off Brief is text from outside. Rendering it must never load an image, a style or a script.
- "Changed on the Idea since" compares the stored Hand-off Brief, section by section, with one written from the Idea as it is now. Notes and Links are in neither, so they don't count.
- This Prototype contains the start page and the Idea page of the earlier runs with small changes. Where they differ, this one counts.
