# Screens with a prototype

This doc holds every rule for a screen while its `docs/design/<screen>/prototype.html` exists and counts before the app, as `DESIGN.md` § Which source counts says. A screen without a prototype needs none of it.

- **Build the screen like its prototype.** `DESIGN.md` § Which source counts says what in it counts.
- **A departure from it** needs the maintainer's approval first, also where the prototype breaks a rule of ours or fails the accessibility scan. Once approved, note it as in [Approving a departure](#approving-a-departure).
- **Something the app shows and the prototype doesn't** goes, unless the maintainer decides otherwise. When it may have to stay, such as a function that would be lost, ask before removing it.
- **Something the prototype shows and an open issue builds** is not a difference until that issue.
- **Before the review**, add the screens and states the change touches as in [Adding a screen or a state](#adding-a-screen-or-a-state) and run `pnpm prototype:compare <scratchpad>/prototype` on the committed change. Look at every pair and settle each difference, those in the list and those you see only in the pictures: fix it, or ask the maintainer.
- **Before the push**, the comparison of the final commit lists no undecided difference for the screens the change touches. A difference that another open ticket corrects counts as decided once the pull request names that ticket; one the change introduces or its own ticket should correct doesn't.
- **Once all its screens are built**, it is deleted as in [Deleting a prototype](#deleting-a-prototype). From then on the app and `DESIGN.md` count.

## The comparison

`pnpm prototype:compare <new directory> [screen …]` opens the app and the prototypes in matching states, at desktop and phone size, in light and dark mode. It takes a few seconds for each screen after the stack has started, compares the worktree as it is, also uncommitted, and starts the worktree's e2e stack on a fresh database. Without a screen it compares all of them; a wrong name lists them. When no screen is listed, the command says so and ends.

The directory then holds:

- `<screen>-<size>-<mode>.png`: the prototype on the left, the app on the right.
- `differences.md`: every measured difference in size, spacing, font, color, border and corners, in three lists:
  - **Undecided**: fix each one, or ask the maintainer.
  - **Approved in a screen's record**: see [Approving a departure](#approving-a-departure).
  - **Left to an open issue**: what the prototype shows and an issue still builds.

A part one side doesn't show has the measure `shown`. The command measures only the parts it knows. What stands on one side alone, a wrong order or other wording shows only in the pictures.

## Approving a departure

Once the maintainer approves a difference, copy its row from `differences.md` into the record beside the prototype and write the reason into the last column:

```md
## Departures from the prototype

| Screen   | Part         | Measure     | Prototype | App | Where   | Why |
| -------- | ------------ | ----------- | --------- | --- | ------- | --- |
| problems | Chosen group | font weight | 550       | 600 | desktop | …   |
```

The approval covers exactly these two values in these places, so a later change of either is undecided again. A departure nothing measures, such as another order, gets a row too, in words of your own; the design reviewer reads it.

## Adding a screen or a state

A ticket that changes how a screen looks adds the screens and states it touches, all in `scripts/prototype-comparison/`:

1. **The content:** when the app needs an Idea or a Problem in a state that isn't there yet, create it in `capture-compared-content.ts` with the helpers from `e2e/` and return its address. Give it a name in `ComparedContent`. `appAddress` gets these addresses. Choose the state the prototype's example is in.
2. **The screen:** add a `ComparedScreen` in `screens/`, one file for each state, and list it in `compared-screens.ts`. States that differ only in their texts and data share a file that exports them as a list. `design` is the prototype that counts according to `DESIGN.md` § Which source counts. `prepareApp` and `preparePrototype` bring the loaded page into its state, such as an open form. Parts that several states share go into a list of their own; `changeParts` adapts it to one state, and `findOnBothSides` finds what both sides name the same way. The screens of the redesign are examples of all this: `git show 82073dfb:scripts/prototype-comparison/screens/<file>`, and `git ls-tree --name-only 82073dfb scripts/prototype-comparison/screens/` lists them.
3. **The parts:** name each element a person sees, icons included, and say where it is on each side. In the app prefer a role and a name; the prototype never changes, so its classes are fine.
   - Point both sides at the same thing, such as the element that draws the surface. Otherwise the list shows differences nobody can see.
   - Every part says where its vertical position is measured from: `below` another part or the window, or `alongside` a part beside or around it. `after` does the same for the horizontal position. This way one difference further up doesn't repeat in every part below it. The space isn't measured while one side lacks the other part, which is a difference of its own.
   - `leaveOut` names only what follows from the example content, such as the width of a Title. Never use it for a difference: that needs an approval.
   - `leftToIssue` takes the number of the open issue that builds the part. The ticket that closes the issue removes it; the command refuses to run while the issue is closed.
4. **The check:** run the command for the screen and look at the pictures. Both sides must show the same state, and each listed difference must be one you can find in them.

A part neither side shows at a size ends the command with an error unless `onlyOn` names the other size, so that a changed name doesn't go unnoticed. When a ticket changes the app's markup, it updates the parts that point at it: `shown | yes | no` for something the app does show means that the part has lost its element.

## Deleting a prototype

A prototype goes once every screen it shows is built. Until then it stays, also when some of its screens are finished.

1. Compare all its screens one last time, and have an independent reviewer look at the pictures.
2. Check that `DESIGN.md` holds everything of its look that other screens share, and add what is missing. The prototype is the only place to look it up.
3. Show the maintainer the result. Delete nothing before they approve it.
4. Delete `prototype.html`, its screens in `scripts/prototype-comparison/` and the content only they use. The brief and the record stay; take out what points to the prototype.
