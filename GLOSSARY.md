# Alexandria

A personal tool for collecting ideas and helping them mature until they are ready to act on, used by people through the web UI and by AI agents through MCP.

## People and agents

**Account**:
Someone allowed into the instance, identified by their upstream login. Every Account shares the instance's one collection.
_Avoid_: User, member

**Agent**:
An AI client connected over MCP that acts on behalf of an Account; what it does is attributed to both.
_Avoid_: Bot, assistant, client

**Grant**:
An Account's lasting consent for one Agent to use the collection over MCP, given once on the consent screen and remembered until it expires or is revoked, which also revokes every token issued under it.
_Avoid_: Authorization, permission, connection

**Connect Request**:
One attempt by an Agent to get a Grant, tied to the browser it started in; it ends when the Account allows or denies it, when an existing Grant already covers it, or when it expires.
_Avoid_: Connection, interaction, authorization request

## Ideas

**Idea**:
A possible thing to make or do, held in the collection so it can mature over time.
_Avoid_: Note, entry, thought

**Capture**:
Recording a new Idea in the collection, by a person or an Agent. It starts as a Spark, or outside the Lifecycle if its Idea Type is Other.
_Avoid_: Create, add, save

**Title**:
A few words that name an Idea or a Problem, unique among Ideas or among Problems and shown wherever they are listed; people and agents can change it at any time. An Idea and a Problem may share a Title.
_Avoid_: Name, label, heading

**Core Statement**:
The short, rewritable sentence or two that says what an Idea is.
_Avoid_: Summary, body

**Contribution**:
An append-only addition to an Idea, such as a note, Question, answer or critique, attributed to the account that made it and, when it came over MCP, the agent that made it.
_Avoid_: Comment, edit, log entry

**Note**:
A Contribution of free text, such as a thought, a piece of research or a critique, that a person or agent adds to an Idea; like every Contribution, it can't be edited or deleted. It is not an Idea of its own.
_Avoid_: Comment, memo, annotation

**History**:
All Contributions to an Idea except its Notes, newest first, as a record of what changed, by whom and, where known, when.
_Avoid_: Change log, activity, timeline

**Proposal**:
A rewrite of an Idea's Core Statement or a Merge suggested by an agent, which takes effect only once a person approves it, perhaps after editing the Core Statement or, for a Merge, the Title. Approved and rejected Proposals are recorded among the Contributions of every Idea they concern, and an approved Merge on the new Idea too. An open Proposal never expires, but turns stale, and can no longer be decided, when a conflicting change overtakes it, such as another rewrite of the Core Statement, the Idea's deletion, or one of the Ideas to Merge being merged, deleted, Graduated or retyped to Other.
_Avoid_: Suggestion, draft

**Idea Type**:
The kind of thing an Idea would become: Software, Physical Product, Business, Creative Work, or Other for Ideas that stay outside the Lifecycle. An Idea retyped from Other enters the Lifecycle as a Spark; one retyped to Other leaves it and loses its stage; one retyped between Lifecycle types keeps its stage.
_Avoid_: Category, tag

**Merge**:
Combining two or more Ideas into a new Spark that inherits their Problems, unanswered Questions and Assumptions; the originals stay, frozen at their stage and linked to the new one. Other-type Ideas, Graduated Ideas and originals that were already merged cannot be merged.
_Avoid_: Synthesis, combine, fusion

**Link**:
A typed connection between two Ideas: Builds On, Alternative To, Conflicts With, or Merged Into, which only a Merge creates.
_Avoid_: Relation, reference, connection

**Relationship**:
What a Link says about one of its two Ideas towards the other: Builds On, Built On By, Alternative To, Conflicts With, Merged Into or Merged From. Builds On has a direction, so the other Idea has the Relationship Built On By; a Merge gives each original the Relationship Merged Into and the new Idea Merged From; with Alternative To and Conflicts With both Ideas have the same one.
_Avoid_: Reading

## Maturing

**Lifecycle**:
The ordered stages an Idea passes through as it gains enough structure to act on: Spark, Explored, Shaped, Ready and Graduated, with Shelved reachable from any of them. An Idea moves forward once it meets the next stage's requirements and someone, person or agent, moves it; it can move back at any time, except from Graduated.
_Avoid_: Workflow, status, pipeline

**Problem**:
A need, frustration or observation that Ideas may address, named by its Title and described in a short statement, recorded separately from any Idea and with no stages of its own. An Idea needs at least one before it can be Explored.
_Avoid_: Pain point, issue, opportunity

**Question**:
Something open about an Idea. A Blocking Question has to be answered before the Idea can be Shaped; others can stay open.
_Avoid_: Unknown, todo

**Assumption**:
Something an Idea takes for granted, which is Untested, Confirmed or Refuted. A Refuted Assumption warns that the Idea may need rethinking but does not block any stage.
_Avoid_: Hypothesis, risk

**Graduated**:
The final stage, where an Idea leaves the Lifecycle because the work has moved elsewhere, leaving a Hand-off Brief and a link to where it continues.
_Avoid_: Done, built, completed, archived

**First Step**:
The one concrete action that starts the work on an Idea; an Idea needs it to become Ready.
_Avoid_: Next action, task, todo

**Hand-off Brief**:
A summary of an Idea for whoever continues the work, assembled from its Title, Core Statement, Idea Type, Scale, Problems, answered Questions, Assumptions and First Step, leaving out what the Idea doesn't have. An Idea has one while it is Ready, unless it was merged into another, and it follows every change to the Idea. At Graduation it is kept as it stands, with the Graduation link added. An agent may then attach a richer version of its own, which is shown alongside it.
_Avoid_: Summary, export, report

**Shelved**:
The stage of an Idea deliberately parked; it can be revived to the stage it left.
_Avoid_: Archived, abandoned, deleted

**Needs you**:
An Idea or a Merge Proposal waits for the person, for the first of these reasons that holds: a Proposal waits for a decision, a Blocking Question has no answer, the Idea can move to its next stage, or an Assumption was Refuted in the last 14 days. A Shelved Idea and a merged original need nobody, and a Graduated Idea only while a new Core Statement is proposed.
_Avoid_: To-do, inbox, attention

## Village

**Village**:
A picture of the collection to wander through, which shows every Idea as a Building whose form reflects how far the Idea has matured. Merged originals are left out, so their Bricks count only once, in the new Idea. The Timeline also shows it as it was on an earlier day.
_Avoid_: Town, city, map

**Building**:
How an Idea appears: as a model in the Village and as a drawing elsewhere, such as in the list of Ideas; its form is set by the Idea's stage and Scale, and its colour by its Idea Type. In the Village, from Shaped on, the model of a Custom Building Set takes the place of both. There its small details, and whether an Other-type Idea stands as trees, a statue or a lamp post, are chosen once per Idea and stay the same, and while its Idea is Shelved, vines and boards lie over it. As a drawing, an Other-type Idea is a tree, a Shelved one is grey with boards over it, and a merged original, which has no Building in the Village, is grey.
_Avoid_: House, model, structure

**Brick**:
The Building of a Spark: a loose brick in the Brickyard, not yet built on.
_Avoid_: Seed, block

**Construction Site**:
The Building of an Explored Idea, the same for every Scale.
_Avoid_: Plot, foundation

**Scale**:
Whether an Idea is Small or Large, required from Shaped on, which decides how its Building grows after the Construction Site, unless the Idea has a Custom Building Set: hut, house and mansion for Small; supermarket, skyscraper and tower complex for Large.
_Avoid_: Size, flow, importance

**Custom Building Set**:
Building models that an agent hands in for one Idea, one each for Shaped, Ready and Graduated, replacing the default forms for those stages.
_Avoid_: Custom model, skin

**Neighbourhood**:
The part of the Village where the Ideas that address the same Problem stand together. It stays in one piece however many Ideas it holds, and moves only to make room for a crowded one or to close a gap closer to the centre. Once no Ideas stand there, it gives up its place.
_Avoid_: District, quarter, cluster

**Cell**:
A square piece of the Village with room for 16 Plots. A Neighbourhood has only as many Cells as its Ideas need, each beside another. Each Cell belongs to one Neighbourhood at most.
_Avoid_: Tile, block

**Brickyard**:
The edge of the Village where Ideas lie until they are linked to a Problem.
_Avoid_: Inbox, backlog

**Timeline**:
What shows the Village on any day since its first change with a date, or replays them all. On an earlier day each Building has the form its Idea had led to by then, on the Plot it has today.
_Avoid_: History, calendar

**Sign**:
What names a Neighbourhood or the Brickyard in the Village. It never covers a Building, so it may be small or missing where there is no room. The sign of a Neighbourhood opens its Problem.
_Avoid_: Label, chip

**Plot**:
The piece of ground an Idea's Building stands on, whatever the Building's form, given the first time the Village is shown after the Idea arrives in a Neighbourhood or the Brickyard. The Idea keeps its Plot until it leaves, or until moving it saves a Cell or a row of the Brickyard. When a Neighbourhood moves, its Plots move with everything that stands on them.
_Avoid_: Spot, lot, position
