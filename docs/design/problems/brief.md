# Brief: Problems

- **Audience:** one person, the only user. Agents also add, rename and link Problems over MCP.
- **Main task:** see which Problems there are and which Ideas address each, then add a Problem, or capture or continue an Idea for one.
- **Questions, ranked:**
  1. Which Problems do I have, and which have no Idea yet?
  2. What do I already have against this Problem?
  3. Is this Problem already in the collection?
- **Pattern of use:** looking through a few times a month, and adding one whenever it comes up. There are dozens of Problems, each with none to about ten Ideas.
- **Mode:** Extend. The look, navigation and components come from [DESIGN.md](../../../DESIGN.md), [Mature an Idea](../mature-an-idea/record.md), [Merge Ideas](../merge-ideas/record.md), [Graduate an Idea](../graduate-an-idea/record.md) and [Capture an Idea](../capture-an-idea/record.md).
- **Main device:** desktop-first for the list and the Problem page, phone-first for adding a Problem. Everything works on both.
- **Included:** the Problems list with search and groups; the Problem page; adding a Problem from the header, the Problems page and the capture form; linking from the Problem and from the Idea; unlinking on the Idea page; capturing an Idea for a Problem; and deleting.
- **Not included:** adding a Problem on the Idea page, merging Problems, the Village, the MCP tools, sorting by date, and what happens to the stage of an Idea that loses its last Problem.
- **Content:** English UI with the terms of `GLOSSARY.md` and invented Problems. Among them are near-duplicates, a taken Title, texts at their limits, Problems with no Idea, one and many, merged originals, and an empty collection.
- **Limits:**
  - The domain model, the backend and the MCP tools stay as they are.
  - Problems are "added". "Capture" is only for Ideas.
  - Title (60 characters) and statement (300 characters) are required. Similar Problems never block adding. Only an identical Title does.
  - A Problem written in the capture form is saved only together with the Idea, and never twice.
  - A Problem can't be deleted while Ideas are linked to it. Merged originals count as linked, and can only be deleted, not unlinked.
  - It can be built with the app's own controls, in light and dark mode.
  - It is accessible by keyboard and screen reader.
- **Success**, on phone and desktop:
  - Problems without an Idea can be found without scrolling through the others.
  - An opened Problem shows its statement and its first Ideas without scrolling.
  - A Problem can be added from any screen, and a similar one is noticed before saving.
  - An Idea can be captured for a Problem without searching for that Problem.
  - Writing a new Problem in the capture form loses no text and doesn't make the form noticeably longer.
  - When a Problem can't be deleted, you see which Ideas are linked and get to them in one step.
