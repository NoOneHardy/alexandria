import {randomUUID} from 'node:crypto'
import {contributionKindSchema} from '@alexandria/common/contribution-kind-schema'
import type {Contribution} from '@alexandria/common/contribution-schema'
import type {DecidedProposal} from '@alexandria/common/decided-proposal-schema'
import {ideaMatchesSearch} from '@alexandria/common/idea-matches-search'
import {isMovableStage} from '@alexandria/common/is-movable-stage'
import type {Idea} from '@alexandria/common/idea-schema'
import type {MergeIdeas} from '@alexandria/common/merge-ideas-schema'
import {isMergeableIdea} from '@alexandria/common/is-mergeable-idea'
import {isMergedOriginal} from '@alexandria/common/is-merged-original'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import {ideaTypeSchema} from '@alexandria/common/idea-type-schema'
import {
  type LifecycleStage,
  lifecycleStageSchema
} from '@alexandria/common/lifecycle-stage-schema'
import {
  type LinkRelationship,
  linkRelationshipSchema
} from '@alexandria/common/link-relationship-schema'
import type {Link} from '@alexandria/common/link-schema'
import {
  type LinkType,
  linkTypeSchema
} from '@alexandria/common/link-type-schema'
import {and, eq, inArray, or, sql} from 'drizzle-orm'
import {alias} from 'drizzle-orm/sqlite-core'
import {accounts as accountsTable} from '../accounts/index.ts'
import type {Database} from '../db/models/database.ts'
import type {Problem} from '@alexandria/common/problem-schema'
import type {Question} from '@alexandria/common/question-schema'
import type {Assumption} from '@alexandria/common/assumption-schema'
import {ProblemNotFoundError, type Problems} from '../problems/index.ts'
import {findTitleHolder} from '../shared/find-title-holder.ts'
import {isAnyOf} from '../shared/is-any-of.ts'
import type {Actor} from '../shared/models/actor.ts'
import {AssumptionNotFoundError} from './errors/assumption-not-found.error.ts'
import {IdeaGraduatedError} from './errors/idea-graduated.error.ts'
import {IdeaNotGraduatedError} from './errors/idea-not-graduated.error.ts'
import {IdeaLinkedToItselfError} from './errors/idea-linked-to-itself.error.ts'
import {IdeaMergedError} from './errors/idea-merged.error.ts'
import {IdeaNotFoundError} from './errors/idea-not-found.error.ts'
import {IdeaNotMergeableError} from './errors/idea-not-mergeable.error.ts'
import {IdeaVersionConflictError} from './errors/idea-version-conflict.error.ts'
import {IdeaOutsideLifecycleError} from './errors/idea-outside-lifecycle.error.ts'
import {IdeaShelvedError} from './errors/idea-shelved.error.ts'
import {LinkAlreadyExistsError} from './errors/link-already-exists.error.ts'
import {LinkNotFoundError} from './errors/link-not-found.error.ts'
import {QuestionNotFoundError} from './errors/question-not-found.error.ts'
import {StageSkippedError} from './errors/stage-skipped.error.ts'
import {StageRequirementsMissingError} from './errors/stage-requirements-missing.error.ts'
import {IdeaTitleTakenError} from './errors/idea-title-taken.error.ts'
import {UnknownProblemIdsError} from './errors/unknown-problem-ids.error.ts'
import {groupByIdea} from './group-by-idea.ts'
import {listMissingRequirements} from './list-missing-requirements.ts'
import {writeHandOffBrief} from '@alexandria/common/write-hand-off-brief'
import type {GateFacts} from './models/gate-facts.ts'
import type {IdeaListeners} from './models/idea-listeners.ts'
import type {IdeaParts} from './models/idea-parts.ts'
import type {Ideas} from './models/ideas.ts'
import {assumptions as assumptionsTable} from './tables/assumptions.table.ts'
import {contributions as contributionsTable} from './tables/contributions.table.ts'
import {ideaProblems as ideaProblemsTable} from './tables/idea-problems.table.ts'
import {ideas as ideasTable} from './tables/ideas.table.ts'
import {links as linksTable} from './tables/links.table.ts'
import {questions as questionsTable} from './tables/questions.table.ts'

type IdeaRow = typeof ideasTable.$inferSelect
type ContributionDraft = Pick<Contribution, 'kind' | 'body'> & {
  questionId?: string
  assumptionId?: string
  linkRelationship?: LinkRelationship
  note?: string | null
  previousBody?: string
  decidedProposal?: DecidedProposal
}

const stages = lifecycleStageSchema.options
const {spark, ready, graduated} = lifecycleStageSchema.enum
const {shelved} = ideaStageSchema.enum
const {other} = ideaTypeSchema.enum

const mergedInto = linkRelationshipSchema.enum['merged-into']
const buildsOn = linkTypeSchema.enum['builds-on']

const RELATIONSHIP_FROM_OTHER_END: Record<LinkRelationship, LinkRelationship> =
  {
    'builds-on': 'built-on-by',
    'built-on-by': 'builds-on',
    'alternative-to': 'alternative-to',
    'conflicts-with': 'conflicts-with',
    'merged-into': 'merged-from',
    'merged-from': 'merged-into'
  }

const fromIdeas = alias(ideasTable, 'from_ideas')
const toIdeas = alias(ideasTable, 'to_ideas')

const questionColumns = {
  id: questionsTable.id,
  text: questionsTable.text,
  blocking: questionsTable.blocking,
  answer: questionsTable.answer
}

const assumptionColumns = {
  id: assumptionsTable.id,
  text: assumptionsTable.text,
  state: assumptionsTable.state,
  note: assumptionsTable.note
}

// The stage whose requirements an Idea reports: the next one, or its own at
// the end of the Lifecycle, so a requirement lost there still shows.
function findGateStage(stage: LifecycleStage): LifecycleStage {
  return stages[stages.indexOf(stage) + 1] ?? stage
}

// A symmetric Link is stored with its Ideas in a fixed order, so that it is the
// same row whichever Idea it was added from.
function orderLinkEnds(
  type: LinkType,
  ideaId: string,
  linkedIdeaId: string
): {fromIdeaId: string; toIdeaId: string} {
  return type === buildsOn || ideaId < linkedIdeaId
    ? {fromIdeaId: ideaId, toIdeaId: linkedIdeaId}
    : {fromIdeaId: linkedIdeaId, toIdeaId: ideaId}
}

function buildUntestedAssumption(
  text: string
): Pick<Assumption, 'text' | 'state' | 'note'> {
  return {text, state: 'untested', note: null}
}

function buildIdeaRow({
  title,
  coreStatement,
  ideaType,
  stage,
  scale
}: Pick<
  IdeaRow,
  'title' | 'coreStatement' | 'ideaType' | 'stage' | 'scale'
>): IdeaRow {
  return {
    id: randomUUID(),
    title,
    coreStatement,
    ideaType,
    stage,
    shelvedFrom: null,
    scale,
    firstStep: null,
    graduationLink: null,
    handOffBrief: null,
    agentHandOffBrief: null,
    agentHandOffBriefAgentName: null,
    mergedIntoTitle: null,
    version: 1
  }
}

function refuseStale(row: IdeaRow, version: number): void {
  if (row.version !== version) throw new IdeaVersionConflictError()
}

function refuseMerged({id, mergedIntoTitle}: IdeaRow): void {
  if (mergedIntoTitle !== null) throw new IdeaMergedError(id, mergedIntoTitle)
}

function refuseUnmergeableRow(row: IdeaRow): void {
  if (!isMergeableIdea(row)) throw new IdeaNotMergeableError(row.id)
}

export function createIdeas(db: Database, problems: Problems): Ideas {
  const subscribers: Partial<IdeaListeners>[] = []

  function readContributionsByIdea(
    ideaIds: string[]
  ): (ideaId: string) => Contribution[] {
    const rows = db
      .select({
        ideaId: contributionsTable.ideaId,
        kind: contributionsTable.kind,
        body: contributionsTable.body,
        questionId: contributionsTable.questionId,
        assumptionId: contributionsTable.assumptionId,
        linkRelationship: contributionsTable.linkRelationship,
        note: contributionsTable.note,
        previousBody: contributionsTable.previousBody,
        decidedProposal: contributionsTable.decidedProposal,
        accountId: contributionsTable.accountId,
        accountName: accountsTable.displayName,
        agentClientId: contributionsTable.agentClientId,
        agentName: contributionsTable.agentName,
        createdAt: contributionsTable.createdAt
      })
      .from(contributionsTable)
      .innerJoin(
        accountsTable,
        eq(contributionsTable.accountId, accountsTable.id)
      )
      .where(isAnyOf(contributionsTable.ideaId, ideaIds))
      .orderBy(sql`${contributionsTable}.rowid`)
      .all()
    return groupByIdea(
      rows.map((row) => ({
        ...row,
        createdAt: row.createdAt?.toISOString() ?? null
      }))
    )
  }

  function readLinkedProblemsByIdea(
    ideaIds: string[]
  ): (ideaId: string) => Idea['problems'] {
    const problemLinks = db
      .select({
        ideaId: ideaProblemsTable.ideaId,
        problemId: ideaProblemsTable.problemId
      })
      .from(ideaProblemsTable)
      .where(isAnyOf(ideaProblemsTable.ideaId, ideaIds))
      .all()
    const linksByProblem = Map.groupBy(problemLinks, ({problemId}) => problemId)
    return groupByIdea(
      problems
        .getMany([...linksByProblem.keys()])
        .flatMap(({id, title, statement}) =>
          (linksByProblem.get(id) ?? []).map(({ideaId}) => ({
            ideaId,
            id,
            title,
            statement
          }))
        )
    )
  }

  function findLinkedProblems(ideaId: string): Idea['problems'] {
    return readLinkedProblemsByIdea([ideaId])(ideaId)
  }

  // Unknown ids in a capture are invalid input, not a missing resource.
  function findCapturedProblems(problemIds: string[]): Problem[] {
    try {
      return problems.getMany([...new Set(problemIds)])
    } catch (error) {
      if (error instanceof ProblemNotFoundError) {
        throw new UnknownProblemIdsError(error.problemIds)
      }
      throw error
    }
  }

  function collectGateFacts(
    row: IdeaRow,
    linkedProblems: Idea['problems'],
    questions: Question[]
  ): GateFacts {
    return {
      problemCount: linkedProblems.length,
      hasScale: row.scale !== null,
      unansweredBlockingQuestionCount: questions.filter(
        ({blocking, answer}) => blocking && answer === null
      ).length,
      hasFirstStep: row.firstStep !== null
    }
  }

  function chooseHandOffBrief(row: IdeaRow, parts: IdeaParts): string | null {
    return row.stage === ready && !isMergedOriginal(row)
      ? writeHandOffBrief({...row, ...parts})
      : row.handOffBrief
  }

  function assembleIdea(row: IdeaRow, parts: IdeaParts): Idea {
    const {agentHandOffBrief, agentHandOffBriefAgentName, ...ideaColumns} = row
    return {
      ...ideaColumns,
      ...parts,
      handOffBrief: chooseHandOffBrief(row, parts),
      agentHandOffBrief:
        agentHandOffBrief === null || agentHandOffBriefAgentName === null
          ? null
          : {text: agentHandOffBrief, agentName: agentHandOffBriefAgentName},
      missingRequirements:
        !isMergedOriginal(row) && isMovableStage(row.stage)
          ? listMissingRequirements(
              findGateStage(row.stage),
              collectGateFacts(row, parts.problems, parts.questions)
            )
          : []
    }
  }

  // Reads each kind of part once for all the Ideas: a query per Idea makes the
  // list slow, and nothing else is answered while SQLite runs.
  function readPartsByIdea(ideaIds: string[]): (ideaId: string) => IdeaParts {
    const getProblems = readLinkedProblemsByIdea(ideaIds)
    const getQuestions = readQuestionsByIdea(ideaIds)
    const getAssumptions = readAssumptionsByIdea(ideaIds)
    const getLinks = readLinksByIdea(ideaIds)
    const getContributions = readContributionsByIdea(ideaIds)
    return (ideaId) => ({
      problems: getProblems(ideaId),
      questions: getQuestions(ideaId),
      assumptions: getAssumptions(ideaId),
      links: getLinks(ideaId),
      contributions: getContributions(ideaId)
    })
  }

  function findIdea(ideaId: string): Idea {
    return assembleIdea(findIdeaRow(ideaId), readPartsByIdea([ideaId])(ideaId))
  }

  function readLinksByIdea(ideaIds: string[]): (ideaId: string) => Link[] {
    const rows = db
      .select({
        id: linksTable.id,
        type: linksTable.type,
        fromIdea: {id: fromIdeas.id, title: fromIdeas.title},
        toIdea: {id: toIdeas.id, title: toIdeas.title}
      })
      .from(linksTable)
      .innerJoin(fromIdeas, eq(fromIdeas.id, linksTable.fromIdeaId))
      .innerJoin(toIdeas, eq(toIdeas.id, linksTable.toIdeaId))
      .where(
        or(
          isAnyOf(linksTable.fromIdeaId, ideaIds),
          isAnyOf(linksTable.toIdeaId, ideaIds)
        )
      )
      .orderBy(sql`${linksTable}.rowid`)
      .all()
    return groupByIdea(
      rows.flatMap(({id, type, fromIdea, toIdea}) => [
        {
          ideaId: fromIdea.id,
          id,
          relationship: type,
          linkedIdea: toIdea
        },
        {
          ideaId: toIdea.id,
          id,
          relationship: RELATIONSHIP_FROM_OTHER_END[type],
          linkedIdea: fromIdea
        }
      ])
    )
  }

  function findLinks(ideaId: string): Link[] {
    return readLinksByIdea([ideaId])(ideaId)
  }

  function readAssumptionsByIdea(
    ideaIds: string[]
  ): (ideaId: string) => Assumption[] {
    return groupByIdea(
      db
        .select({ideaId: assumptionsTable.ideaId, ...assumptionColumns})
        .from(assumptionsTable)
        .where(isAnyOf(assumptionsTable.ideaId, ideaIds))
        .orderBy(sql`rowid`)
        .all()
    )
  }

  function findAssumptions(ideaId: string): Assumption[] {
    return readAssumptionsByIdea([ideaId])(ideaId)
  }

  function findAssumption(ideaId: string, assumptionId: string): Assumption {
    const assumption = db
      .select(assumptionColumns)
      .from(assumptionsTable)
      .where(
        and(
          eq(assumptionsTable.id, assumptionId),
          eq(assumptionsTable.ideaId, ideaId)
        )
      )
      .get()
    if (assumption === undefined) {
      throw new AssumptionNotFoundError(ideaId, assumptionId)
    }
    return assumption
  }

  function updateAssumption(
    assumptionId: string,
    change: Partial<Pick<Assumption, 'text' | 'state' | 'note'>>
  ): void {
    db.update(assumptionsTable)
      .set(change)
      .where(eq(assumptionsTable.id, assumptionId))
      .run()
  }

  function insertAssumptions(
    ideaId: string,
    assumed: Pick<Assumption, 'text' | 'state' | 'note'>[]
  ): ContributionDraft[] {
    if (assumed.length === 0) return []
    const rows = assumed.map(({text, state, note}) => ({
      id: randomUUID(),
      ideaId,
      text,
      state,
      note
    }))
    db.insert(assumptionsTable).values(rows).run()
    return rows.map(({id, text}) => ({
      kind: contributionKindSchema.enum['assumption-added'],
      body: text,
      assumptionId: id
    }))
  }

  function readQuestionsByIdea(
    ideaIds: string[]
  ): (ideaId: string) => Question[] {
    return groupByIdea(
      db
        .select({ideaId: questionsTable.ideaId, ...questionColumns})
        .from(questionsTable)
        .where(isAnyOf(questionsTable.ideaId, ideaIds))
        .orderBy(sql`rowid`)
        .all()
    )
  }

  function findQuestions(ideaId: string): Question[] {
    return readQuestionsByIdea([ideaId])(ideaId)
  }

  function findQuestion(ideaId: string, questionId: string): Question {
    const question = db
      .select(questionColumns)
      .from(questionsTable)
      .where(
        and(
          eq(questionsTable.id, questionId),
          eq(questionsTable.ideaId, ideaId)
        )
      )
      .get()
    if (question === undefined) {
      throw new QuestionNotFoundError(ideaId, questionId)
    }
    return question
  }

  function updateQuestion(
    questionId: string,
    change: Partial<Pick<Question, 'text' | 'blocking' | 'answer'>>
  ): void {
    db.update(questionsTable)
      .set(change)
      .where(eq(questionsTable.id, questionId))
      .run()
  }

  function insertQuestions(
    ideaId: string,
    asked: Pick<Question, 'text' | 'blocking'>[]
  ): ContributionDraft[] {
    if (asked.length === 0) return []
    const rows = asked.map(({text, blocking}) => ({
      id: randomUUID(),
      ideaId,
      text,
      blocking,
      answer: null
    }))
    db.insert(questionsTable).values(rows).run()
    return rows.map(({id, text}) => ({
      kind: contributionKindSchema.enum['question-added'],
      body: text,
      questionId: id
    }))
  }

  function findIdeaRow(ideaId: string): IdeaRow {
    const row = db
      .select()
      .from(ideasTable)
      .where(eq(ideasTable.id, ideaId))
      .get()
    if (row === undefined) throw new IdeaNotFoundError(ideaId)
    return row
  }

  function refuseTakenTitle(title: string, ideaId: string): void {
    const holderId = findTitleHolder(db, ideasTable, title, ideaId)
    if (holderId !== undefined) throw new IdeaTitleTakenError(title, holderId)
  }

  function matchesLink(ideaId: string, problemId: string) {
    return and(
      eq(ideaProblemsTable.ideaId, ideaId),
      eq(ideaProblemsTable.problemId, problemId)
    )
  }

  function recordContributions(
    actor: Actor,
    ideaId: string,
    drafts: ContributionDraft[]
  ): void {
    if (drafts.length === 0) return
    const createdAt = new Date()
    db.insert(contributionsTable)
      .values(
        drafts.map((draft) => ({
          id: randomUUID(),
          ideaId,
          accountId: actor.accountId,
          agentClientId: actor.agent?.clientId ?? null,
          agentName: actor.agent?.name ?? null,
          createdAt,
          kind: draft.kind,
          body: draft.body,
          questionId: draft.questionId ?? null,
          assumptionId: draft.assumptionId ?? null,
          linkRelationship: draft.linkRelationship ?? null,
          note: draft.note ?? null,
          previousBody: draft.previousBody ?? null,
          decidedProposal: draft.decidedProposal ?? null
        }))
      )
      .run()
  }

  // The caller read only its own Idea, so this one has no version to check.
  function recordOnLinkedIdea(
    actor: Actor,
    ideaTitle: string,
    kind: 'link-added' | 'link-removed',
    {relationship, linkedIdea}: Pick<Link, 'relationship' | 'linkedIdea'>
  ): void {
    db.update(ideasTable)
      .set({version: sql`${ideasTable.version} + 1`})
      .where(eq(ideasTable.id, linkedIdea.id))
      .run()
    recordContributions(actor, linkedIdea.id, [
      {
        kind,
        body: ideaTitle,
        linkRelationship: RELATIONSHIP_FROM_OTHER_END[relationship]
      }
    ])
  }

  function findMovableStage(current: IdeaRow): LifecycleStage {
    const {id, stage} = current
    if (stage === null) throw new IdeaOutsideLifecycleError(id)
    if (stage === shelved) throw new IdeaShelvedError(id)
    if (stage === graduated) throw new IdeaGraduatedError(id)
    return stage
  }

  function refuseUnreadyForwardMove(
    current: IdeaRow,
    from: LifecycleStage,
    stage: LifecycleStage
  ): void {
    if (stage !== findGateStage(from)) throw new StageSkippedError(from, stage)
    const missingRequirements = listMissingRequirements(
      stage,
      collectGateFacts(
        current,
        findLinkedProblems(current.id),
        findQuestions(current.id)
      )
    )
    if (missingRequirements.length > 0) {
      throw new StageRequirementsMissingError(stage, missingRequirements)
    }
  }

  function findCurrentIdeaRow(ideaId: string, version: number): IdeaRow {
    const row = findIdeaRow(ideaId)
    refuseStale(row, version)
    return row
  }

  // A merged original says so even to a caller with an old version, who would
  // otherwise read it again only to be refused once more.
  function findWritableIdeaRow(ideaId: string, version: number): IdeaRow {
    const row = findIdeaRow(ideaId)
    refuseMerged(row)
    refuseStale(row, version)
    return row
  }

  // For a Merge its caller guards some other way than by the Ideas' versions.
  function findCurrentMergeableRow(ideaId: string): IdeaRow {
    const row = findIdeaRow(ideaId)
    refuseMerged(row)
    refuseUnmergeableRow(row)
    return row
  }

  function insertIdeaWithProblems(
    row: IdeaRow,
    linkedProblems: Pick<Problem, 'id' | 'statement'>[]
  ): ContributionDraft[] {
    db.insert(ideasTable).values(row).run()
    if (linkedProblems.length > 0) {
      const linkedAt = new Date()
      db.insert(ideaProblemsTable)
        .values(
          linkedProblems.map(({id}) => ({
            ideaId: row.id,
            problemId: id,
            linkedAt
          }))
        )
        .run()
    }
    return linkedProblems.map(({statement}) => ({
      kind: contributionKindSchema.enum['problem-linked'],
      body: statement
    }))
  }

  function freezeOriginal(
    actor: Actor,
    original: IdeaRow,
    newIdea: Pick<IdeaRow, 'id' | 'title'>,
    approvalDrafts: ContributionDraft[]
  ): void {
    db.update(ideasTable)
      .set({mergedIntoTitle: newIdea.title, version: original.version + 1})
      .where(eq(ideasTable.id, original.id))
      .run()
    db.insert(linksTable)
      .values({
        id: randomUUID(),
        type: mergedInto,
        fromIdeaId: original.id,
        toIdeaId: newIdea.id
      })
      .run()
    recordContributions(actor, original.id, [
      ...approvalDrafts,
      {
        kind: contributionKindSchema.enum.merged,
        body: newIdea.title,
        linkRelationship: mergedInto
      }
    ])
    for (const {afterMerge} of subscribers) afterMerge?.(original.id)
  }

  function combineIdeas(
    actor: Actor,
    originals: IdeaRow[],
    {title, coreStatement, ideaType}: Omit<MergeIdeas, 'originals'>,
    approvalDrafts: ContributionDraft[] = []
  ): Idea {
    const row = buildIdeaRow({
      title,
      coreStatement,
      ideaType,
      stage: spark,
      scale: null
    })
    refuseTakenTitle(title, row.id)
    const problemsById = new Map(
      originals
        .flatMap(({id}) => findLinkedProblems(id))
        .map((problem) => [problem.id, problem])
    )
    const problemDrafts = insertIdeaWithProblems(row, [
      ...problemsById.values()
    ])
    recordContributions(actor, row.id, [
      {kind: contributionKindSchema.enum.captured, body: coreStatement},
      ...approvalDrafts,
      ...originals.map((original): ContributionDraft => ({
        kind: contributionKindSchema.enum.merged,
        body: original.title,
        linkRelationship: RELATIONSHIP_FROM_OTHER_END[mergedInto]
      })),
      ...problemDrafts,
      ...insertQuestions(
        row.id,
        originals
          .flatMap(({id}) => findQuestions(id))
          .filter(({answer}) => answer === null)
      ),
      ...insertAssumptions(
        row.id,
        originals.flatMap(({id}) => findAssumptions(id))
      )
    ])
    for (const original of originals) {
      freezeOriginal(actor, original, row, approvalDrafts)
    }
    return findIdea(row.id)
  }

  function announceUnmergeable(ideaId: string): void {
    for (const {afterBecomingUnmergeable} of subscribers) {
      afterBecomingUnmergeable?.(ideaId)
    }
  }

  function renameOnOriginals(ideaId: string, title: string): void {
    db.update(ideasTable)
      .set({mergedIntoTitle: title})
      .where(
        inArray(
          ideasTable.id,
          db
            .select({originalId: linksTable.fromIdeaId})
            .from(linksTable)
            .where(
              and(
                eq(linksTable.type, mergedInto),
                eq(linksTable.toIdeaId, ideaId)
              )
            )
        )
      )
      .run()
  }

  // Runs the change in one transaction against the version the caller read,
  // so a stale write changes nothing.
  function changeIdea(
    actor: Actor,
    ideaId: string,
    version: number,
    applyChange: (current: IdeaRow) => ContributionDraft[]
  ): Idea {
    return db.transaction(() => {
      const current = findWritableIdeaRow(ideaId, version)
      const drafts = applyChange(current)
      if (drafts.length > 0) {
        db.update(ideasTable)
          .set({version: version + 1})
          .where(eq(ideasTable.id, ideaId))
          .run()
        recordContributions(actor, ideaId, drafts)
      }
      return findIdea(ideaId)
    })
  }

  // For a change its caller guards some other way than by the Idea's version.
  function changeCurrentIdea(
    actor: Actor,
    ideaId: string,
    applyChange: (current: IdeaRow) => ContributionDraft[]
  ): Idea {
    return changeIdea(actor, ideaId, findIdeaRow(ideaId).version, applyChange)
  }

  function updateCoreStatement(ideaId: string, coreStatement: string): void {
    db.update(ideasTable)
      .set({coreStatement})
      .where(eq(ideasTable.id, ideaId))
      .run()
    for (const {afterCoreStatementChange} of subscribers) {
      afterCoreStatementChange?.(ideaId)
    }
  }

  return {
    capture(actor, input) {
      const row = buildIdeaRow({
        ...input,
        stage: input.ideaType === other ? null : spark,
        scale: input.scale ?? null
      })
      return db.transaction(() => {
        refuseTakenTitle(row.title, row.id)
        const linkedProblems = findCapturedProblems(input.problemIds)
        const problemDrafts = insertIdeaWithProblems(row, linkedProblems)
        recordContributions(actor, row.id, [
          {
            kind: contributionKindSchema.enum.captured,
            body: input.coreStatement
          },
          ...(row.scale === null
            ? []
            : [
                {
                  kind: contributionKindSchema.enum['scale-set'],
                  body: row.scale
                }
              ]),
          ...problemDrafts,
          ...insertQuestions(
            row.id,
            input.questions.map((text) => ({text, blocking: false}))
          ),
          ...insertAssumptions(
            row.id,
            input.assumptions.map(buildUntestedAssumption)
          )
        ])
        return findIdea(row.id)
      })
    },
    merge(actor, {originals, ...newIdea}) {
      return db.transaction(() =>
        combineIdeas(
          actor,
          originals.map(({ideaId, version}) => {
            const row = findWritableIdeaRow(ideaId, version)
            refuseUnmergeableRow(row)
            return row
          }),
          newIdea
        )
      )
    },
    rename(actor, {ideaId, title, version}) {
      return changeIdea(actor, ideaId, version, (current) => {
        if (current.title === title) return []
        refuseTakenTitle(title, ideaId)
        db.update(ideasTable)
          .set({title})
          .where(eq(ideasTable.id, ideaId))
          .run()
        renameOnOriginals(ideaId, title)
        return [
          {
            kind: contributionKindSchema.enum['title-changed'],
            body: title,
            previousBody: current.title
          }
        ]
      })
    },
    rewriteCoreStatement(actor, {ideaId, coreStatement, version}) {
      return changeIdea(actor, ideaId, version, (current) => {
        if (current.coreStatement === coreStatement) return []
        updateCoreStatement(ideaId, coreStatement)
        return [
          {
            kind: contributionKindSchema.enum['core-statement-rewritten'],
            body: coreStatement,
            previousBody: current.coreStatement
          }
        ]
      })
    },
    applyApprovedRewrite(actor, {ideaId, coreStatement, proposal}) {
      return changeCurrentIdea(actor, ideaId, (current) => {
        if (current.coreStatement !== coreStatement) {
          updateCoreStatement(ideaId, coreStatement)
        }
        return [
          {
            kind: contributionKindSchema.enum[
              'core-statement-proposal-approved'
            ],
            body: coreStatement,
            previousBody: current.coreStatement,
            decidedProposal: proposal
          }
        ]
      })
    },
    recordRejectedRewrite(actor, {ideaId, proposal, rejectionReason}) {
      return changeCurrentIdea(actor, ideaId, () => [
        {
          kind: contributionKindSchema.enum['core-statement-proposal-rejected'],
          body: proposal.coreStatement,
          note: rejectionReason,
          decidedProposal: proposal
        }
      ])
    },
    applyApprovedMerge(actor, {ideaIds, proposal, ...newIdea}) {
      return db.transaction(() =>
        combineIdeas(actor, ideaIds.map(findCurrentMergeableRow), newIdea, [
          {
            kind: contributionKindSchema.enum['merge-proposal-approved'],
            body: newIdea.title,
            decidedProposal: proposal
          }
        ])
      )
    },
    recordRejectedMerge(actor, {ideaIds, proposal, rejectionReason}) {
      db.transaction(() => {
        for (const ideaId of ideaIds) {
          changeCurrentIdea(actor, ideaId, () => [
            {
              kind: contributionKindSchema.enum['merge-proposal-rejected'],
              body: proposal.title,
              note: rejectionReason,
              decidedProposal: proposal
            }
          ])
        }
      })
    },
    recordBuildingSetChange(actor, {ideaId, version, change}) {
      return changeIdea(actor, ideaId, version, () => [
        {
          kind: contributionKindSchema.enum['building-set-changed'],
          body: change
        }
      ])
    },
    subscribe(listeners) {
      subscribers.push(listeners)
    },
    list({problemId, stage, ideaType, search} = {}) {
      const rows = db
        .select()
        .from(ideasTable)
        .where(
          and(
            problemId === undefined
              ? undefined
              : inArray(
                  ideasTable.id,
                  db
                    .select({ideaId: ideaProblemsTable.ideaId})
                    .from(ideaProblemsTable)
                    .where(eq(ideaProblemsTable.problemId, problemId))
                ),
            stage === undefined ? undefined : eq(ideasTable.stage, stage),
            ideaType === undefined
              ? undefined
              : eq(ideasTable.ideaType, ideaType)
          )
        )
        .orderBy(sql`rowid`)
        .all()
        .filter((row) => ideaMatchesSearch(row, search))
      const getParts = readPartsByIdea(rows.map(({id}) => id))
      return rows.map((row) => assembleIdea(row, getParts(row.id)))
    },
    listProblemLinks() {
      return db
        .select({
          ideaId: ideaProblemsTable.ideaId,
          problemId: ideaProblemsTable.problemId,
          linkedAt: ideaProblemsTable.linkedAt
        })
        .from(ideaProblemsTable)
        .all()
    },
    get: findIdea,
    refuseUnchangeable(ideaId) {
      refuseMerged(findIdeaRow(ideaId))
    },
    refuseUnmergeable(ideaIds) {
      ideaIds.forEach(findCurrentMergeableRow)
    },
    linkProblem(actor, {ideaId, problemId, version}) {
      return changeIdea(actor, ideaId, version, () => {
        const {statement} = problems.get(problemId)
        const alreadyLinked =
          db
            .select()
            .from(ideaProblemsTable)
            .where(matchesLink(ideaId, problemId))
            .get() !== undefined
        if (alreadyLinked) return []
        db.insert(ideaProblemsTable)
          .values({ideaId, problemId, linkedAt: new Date()})
          .run()
        return [
          {kind: contributionKindSchema.enum['problem-linked'], body: statement}
        ]
      })
    },
    unlinkProblem(actor, {ideaId, problemId, version}) {
      return changeIdea(actor, ideaId, version, () => {
        const linked = findLinkedProblems(ideaId).find(
          ({id}) => id === problemId
        )
        if (linked === undefined) return []
        db.delete(ideaProblemsTable).where(matchesLink(ideaId, problemId)).run()
        return [
          {
            kind: contributionKindSchema.enum['problem-unlinked'],
            body: linked.statement
          }
        ]
      })
    },
    moveStage(actor, {ideaId, stage, version}) {
      return changeIdea(actor, ideaId, version, (current) => {
        const from = findMovableStage(current)
        if (from === stage) return []
        if (stages.indexOf(stage) > stages.indexOf(from)) {
          refuseUnreadyForwardMove(current, from, stage)
        }
        db.update(ideasTable)
          .set({stage})
          .where(eq(ideasTable.id, ideaId))
          .run()
        return [
          {kind: contributionKindSchema.enum['stage-changed'], body: stage}
        ]
      })
    },
    graduate(actor, {ideaId, link, version}) {
      return changeIdea(actor, ideaId, version, (current) => {
        refuseUnreadyForwardMove(current, findMovableStage(current), graduated)
        const handOffBrief = writeHandOffBrief({
          ...current,
          graduationLink: link,
          problems: findLinkedProblems(ideaId),
          questions: findQuestions(ideaId),
          assumptions: findAssumptions(ideaId)
        })
        db.update(ideasTable)
          .set({stage: graduated, graduationLink: link, handOffBrief})
          .where(eq(ideasTable.id, ideaId))
          .run()
        announceUnmergeable(ideaId)
        return [{kind: contributionKindSchema.enum.graduated, body: link}]
      })
    },
    attachHandOffBrief(actor, {ideaId, handOffBrief, version}) {
      return changeIdea(actor, ideaId, version, (current) => {
        if (current.stage !== graduated) throw new IdeaNotGraduatedError(ideaId)
        if (current.agentHandOffBrief === handOffBrief) return []
        db.update(ideasTable)
          .set({
            agentHandOffBrief: handOffBrief,
            agentHandOffBriefAgentName: actor.agent.name
          })
          .where(eq(ideasTable.id, ideaId))
          .run()
        return [
          {
            kind: contributionKindSchema.enum['hand-off-brief-attached'],
            body: handOffBrief,
            ...(current.agentHandOffBrief === null
              ? {}
              : {previousBody: current.agentHandOffBrief})
          }
        ]
      })
    },
    shelve(actor, {ideaId, version}) {
      return changeIdea(actor, ideaId, version, (current) => {
        if (current.stage === null) throw new IdeaOutsideLifecycleError(ideaId)
        if (current.stage === graduated) throw new IdeaGraduatedError(ideaId)
        if (current.stage === shelved) return []
        db.update(ideasTable)
          .set({stage: shelved, shelvedFrom: current.stage})
          .where(eq(ideasTable.id, ideaId))
          .run()
        return [
          {kind: contributionKindSchema.enum['stage-changed'], body: shelved}
        ]
      })
    },
    revive(actor, {ideaId, version}) {
      return changeIdea(actor, ideaId, version, ({stage, shelvedFrom}) => {
        if (stage === null) throw new IdeaOutsideLifecycleError(ideaId)
        if (shelvedFrom === null) return []
        db.update(ideasTable)
          .set({stage: shelvedFrom, shelvedFrom: null})
          .where(eq(ideasTable.id, ideaId))
          .run()
        return [
          {
            kind: contributionKindSchema.enum['stage-changed'],
            body: shelvedFrom
          }
        ]
      })
    },
    setIdeaType(actor, {ideaId, ideaType, version}) {
      return changeIdea(actor, ideaId, version, (current) => {
        if (current.ideaType === ideaType) return []
        if (current.stage === graduated) throw new IdeaGraduatedError(ideaId)
        db.update(ideasTable)
          .set(
            ideaType === other
              ? {ideaType, stage: null, shelvedFrom: null}
              : {ideaType, stage: current.stage ?? spark}
          )
          .where(eq(ideasTable.id, ideaId))
          .run()
        if (ideaType === other) announceUnmergeable(ideaId)
        return [
          {
            kind: contributionKindSchema.enum['type-changed'],
            body: ideaType,
            previousBody: current.ideaType
          }
        ]
      })
    },
    setScale(actor, {ideaId, scale, version}) {
      return changeIdea(actor, ideaId, version, (current) => {
        if (current.scale === scale) return []
        db.update(ideasTable)
          .set({scale})
          .where(eq(ideasTable.id, ideaId))
          .run()
        return [{kind: contributionKindSchema.enum['scale-set'], body: scale}]
      })
    },
    setFirstStep(actor, {ideaId, firstStep, version}) {
      return changeIdea(actor, ideaId, version, (current) => {
        if (current.firstStep === firstStep) return []
        db.update(ideasTable)
          .set({firstStep})
          .where(eq(ideasTable.id, ideaId))
          .run()
        return [
          {kind: contributionKindSchema.enum['first-step-set'], body: firstStep}
        ]
      })
    },
    clearFirstStep(actor, {ideaId, version}) {
      return changeIdea(actor, ideaId, version, ({firstStep}) => {
        if (firstStep === null) return []
        db.update(ideasTable)
          .set({firstStep: null})
          .where(eq(ideasTable.id, ideaId))
          .run()
        return [
          {
            kind: contributionKindSchema.enum['first-step-cleared'],
            body: firstStep
          }
        ]
      })
    },
    addQuestion(actor, {ideaId, text, blocking, version}) {
      return changeIdea(actor, ideaId, version, () =>
        insertQuestions(ideaId, [{text, blocking}])
      )
    },
    answerQuestion(actor, {ideaId, questionId, answer, version}) {
      return changeIdea(actor, ideaId, version, () => {
        if (findQuestion(ideaId, questionId).answer === answer) return []
        updateQuestion(questionId, {answer})
        return [
          {
            kind: contributionKindSchema.enum['question-answered'],
            body: answer,
            questionId
          }
        ]
      })
    },
    reopenQuestion(actor, {ideaId, questionId, version}) {
      return changeIdea(actor, ideaId, version, () => {
        const {answer} = findQuestion(ideaId, questionId)
        if (answer === null) return []
        updateQuestion(questionId, {answer: null})
        return [
          {
            kind: contributionKindSchema.enum['question-reopened'],
            body: answer,
            questionId
          }
        ]
      })
    },
    setQuestionBlocking(actor, {ideaId, questionId, blocking, version}) {
      return changeIdea(actor, ideaId, version, () => {
        if (findQuestion(ideaId, questionId).blocking === blocking) return []
        updateQuestion(questionId, {blocking})
        return [
          {
            kind: contributionKindSchema.enum['blocking-changed'],
            body: blocking ? 'blocking' : 'not-blocking',
            questionId
          }
        ]
      })
    },
    editQuestion(actor, {ideaId, questionId, text, version}) {
      return changeIdea(actor, ideaId, version, () => {
        if (findQuestion(ideaId, questionId).text === text) return []
        updateQuestion(questionId, {text})
        return [
          {
            kind: contributionKindSchema.enum['question-edited'],
            body: text,
            questionId
          }
        ]
      })
    },
    addNote(actor, {ideaId, text, version}) {
      return changeIdea(actor, ideaId, version, () => [
        {kind: contributionKindSchema.enum.note, body: text}
      ])
    },
    addAssumption(actor, {ideaId, text, version}) {
      return changeIdea(actor, ideaId, version, () =>
        insertAssumptions(ideaId, [buildUntestedAssumption(text)])
      )
    },
    editAssumption(actor, {ideaId, assumptionId, text, version}) {
      return changeIdea(actor, ideaId, version, () => {
        if (findAssumption(ideaId, assumptionId).text === text) return []
        updateAssumption(assumptionId, {text})
        return [
          {
            kind: contributionKindSchema.enum['assumption-edited'],
            body: text,
            assumptionId
          }
        ]
      })
    },
    setAssumptionState(actor, {ideaId, assumptionId, state, note, version}) {
      return changeIdea(actor, ideaId, version, () => {
        const current = findAssumption(ideaId, assumptionId)
        const newNote = note ?? null
        if (current.state === state && current.note === newNote) return []
        updateAssumption(assumptionId, {state, note: newNote})
        return [
          {
            kind:
              current.state === state
                ? contributionKindSchema.enum['assumption-note-changed']
                : contributionKindSchema.enum['assumption-state-changed'],
            body: state,
            assumptionId,
            note: newNote
          }
        ]
      })
    },
    addLink(actor, {ideaId, type, linkedIdeaId, version}) {
      return changeIdea(actor, ideaId, version, ({title}) => {
        if (linkedIdeaId === ideaId) throw new IdeaLinkedToItselfError(ideaId)
        const linkedIdea = findIdeaRow(linkedIdeaId)
        refuseMerged(linkedIdea)
        const {changes} = db
          .insert(linksTable)
          .values({
            id: randomUUID(),
            type,
            ...orderLinkEnds(type, ideaId, linkedIdeaId)
          })
          .onConflictDoNothing()
          .run()
        if (changes === 0) {
          throw new LinkAlreadyExistsError(type, ideaId, linkedIdeaId)
        }
        const kind = contributionKindSchema.enum['link-added']
        recordOnLinkedIdea(actor, title, kind, {relationship: type, linkedIdea})
        return [{kind, body: linkedIdea.title, linkRelationship: type}]
      })
    },
    removeLink(actor, {ideaId, linkId, version}) {
      return changeIdea(actor, ideaId, version, ({title}) => {
        const link = findLinks(ideaId).find(({id}) => id === linkId)
        if (link === undefined) throw new LinkNotFoundError(ideaId, linkId)
        refuseMerged(findIdeaRow(link.linkedIdea.id))
        db.delete(linksTable).where(eq(linksTable.id, linkId)).run()
        const kind = contributionKindSchema.enum['link-removed']
        recordOnLinkedIdea(actor, title, kind, link)
        return [
          {
            kind,
            body: link.linkedIdea.title,
            linkRelationship: link.relationship
          }
        ]
      })
    },
    delete(actor, {ideaId, version}) {
      db.transaction(() => {
        const {title} = findCurrentIdeaRow(ideaId, version)
        for (const {beforeDeletion} of subscribers) {
          beforeDeletion?.({id: ideaId, title})
        }
        for (const link of findLinks(ideaId)) {
          if (isMergedOriginal(findIdeaRow(link.linkedIdea.id))) continue
          recordOnLinkedIdea(
            actor,
            title,
            contributionKindSchema.enum['link-removed'],
            link
          )
        }
        db.delete(ideasTable).where(eq(ideasTable.id, ideaId)).run()
      })
      for (const {afterDeletion} of subscribers) afterDeletion?.(ideaId)
    }
  }
}
