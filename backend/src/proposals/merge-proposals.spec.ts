import type {Account} from '@alexandria/common/account-schema'
import {CORE_STATEMENT_MAX_LENGTH} from '@alexandria/common/core-statement-max-length'
import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import {ideaTitleTakenSchema} from '@alexandria/common/idea-title-taken-schema'
import type {MergeProposal} from '@alexandria/common/merge-proposal-schema'
import {proposalSchema} from '@alexandria/common/proposal-schema'
import {TITLE_MAX_LENGTH} from '@alexandria/common/title-max-length'
import type {Client} from '@modelcontextprotocol/client'
import type {FastifyInstance} from 'fastify'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {addQuestionOverHttp} from '../ideas/testing/add-question-over-http.ts'
import {buildContribution} from '../ideas/testing/build-contribution.ts'
import {captureIdeaOverHttp} from '../ideas/testing/capture-idea-over-http.ts'
import {captureReadyIdeaOverHttp} from '../ideas/testing/capture-ready-idea-over-http.ts'
import {deleteIdeaOverHttp} from '../ideas/testing/delete-idea-over-http.ts'
import {graduateIdeaOverHttp} from '../ideas/testing/graduate-idea-over-http.ts'
import {KETTLE_QUESTION} from '../ideas/testing/kettle-question.ts'
import {KETTLE_REPOSITORY_LINK} from '../ideas/testing/kettle-repository-link.ts'
import {KETTLE_STATEMENT} from '../ideas/testing/kettle-statement.ts'
import {mergeIdeasOverHttp} from '../ideas/testing/merge-ideas-over-http.ts'
import {readIdeaOverHttp} from '../ideas/testing/read-idea-over-http.ts'
import {renameIdeaOverHttp} from '../ideas/testing/rename-idea-over-http.ts'
import {rewriteCoreStatementOverHttp} from '../ideas/testing/rewrite-core-statement-over-http.ts'
import {REWRITTEN_KETTLE_STATEMENT} from '../ideas/testing/rewritten-kettle-statement.ts'
import {setIdeaTypeOverHttp} from '../ideas/testing/set-idea-type-over-http.ts'
import {uniqueTitle} from '../ideas/testing/unique-title.ts'
import {expectRefusal} from '../shared/testing/expect-refusal.ts'
import {approveProposalOverHttp} from './testing/approve-proposal-over-http.ts'
import {connectAgentAndDecider} from './testing/connect-agent-and-decider.ts'
import {listProposalsOverMcp} from './testing/list-proposals-over-mcp.ts'
import {MERGE_PROPOSAL_REASON} from './testing/merge-proposal-reason.ts'
import {proposeCoreStatementOverMcp} from './testing/propose-core-statement-over-mcp.ts'
import {proposeMergeOverMcp} from './testing/propose-merge-over-mcp.ts'
import {rejectProposalOverHttp} from './testing/reject-proposal-over-http.ts'

const MERGE_REJECTION_REASON = 'One boils water, the other keeps tea'
const MERGED_TITLE = 'Tea set that knows you'
const EDITED_MERGED_TITLE = 'Tea set for everyone'
const EDITED_MERGED_STATEMENT = 'Tea things that remember each person'

let app: FastifyInstance
let mcp: Client
let cookies: Record<string, string>
let grace: Account
let kettle: Idea
let teapot: Idea

beforeEach(async () => {
  ;({app, mcp, cookies, grace} = await connectAgentAndDecider())
  kettle = await captureIdea()
  teapot = await captureIdea()
})

afterEach(async () => {
  await mcp.close()
  await app.close()
})

function captureIdea(): Promise<Idea> {
  return captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
}

function proposeMerge(originals = [kettle, teapot]): Promise<MergeProposal> {
  return proposeMergeOverMcp(mcp, originals, {
    title: MERGED_TITLE,
    coreStatement: REWRITTEN_KETTLE_STATEMENT,
    ideaType: 'business'
  })
}

function readIdea({id}: Pick<Idea, 'id'>): Promise<Idea> {
  return readIdeaOverHttp(app, cookies, id)
}

async function listIdeas(): Promise<Idea[]> {
  return ideaSchema
    .array()
    .parse(
      (await app.inject({method: 'GET', url: '/api/ideas', cookies})).json()
    )
}

async function findMergedIdea(title: string): Promise<Idea> {
  const merged = (await listIdeas()).find((idea) => idea.title === title)
  if (merged === undefined) throw new Error(`No Idea is called ${title}`)
  return merged
}

async function listStates(): Promise<Record<string, string>> {
  return Object.fromEntries(
    (await listProposalsOverMcp(mcp)).map(({id, state}) => [id, state])
  )
}

describe('approving a Merge Proposal', () => {
  it('merges the Ideas as proposed and records the approval on the new Idea and every original', async () => {
    const proposal = await proposeMerge()

    const response = await approveProposalOverHttp(app, cookies, proposal.id)

    expect(response.statusCode).toBe(200)
    expect(proposalSchema.parse(response.json())).toEqual({
      ...proposal,
      state: 'approved',
      approvedTitle: MERGED_TITLE,
      approvedCoreStatement: REWRITTEN_KETTLE_STATEMENT,
      decidingAccountId: grace.id,
      decidingAccountName: 'Grace Hopper',
      decidedAt: expect.any(String) as string
    })
    const approval = buildContribution({
      kind: 'merge-proposal-approved',
      body: MERGED_TITLE,
      accountId: grace.id,
      accountName: 'Grace Hopper',
      decidedProposal: {
        kind: 'merge',
        id: proposal.id,
        originalTitles: [kettle.title, teapot.title],
        title: MERGED_TITLE,
        coreStatement: REWRITTEN_KETTLE_STATEMENT,
        ideaType: 'business',
        reason: MERGE_PROPOSAL_REASON,
        agentName: 'Claude',
        approvedTitle: MERGED_TITLE,
        approvedCoreStatement: REWRITTEN_KETTLE_STATEMENT
      }
    })
    const merged = await findMergedIdea(MERGED_TITLE)
    expect(merged).toMatchObject({
      coreStatement: REWRITTEN_KETTLE_STATEMENT,
      ideaType: 'business',
      stage: 'spark'
    })
    expect(merged.contributions).toEqual([
      buildContribution({
        kind: 'captured',
        body: REWRITTEN_KETTLE_STATEMENT,
        accountId: grace.id
      }),
      approval,
      ...[kettle, teapot].map(({title}) =>
        buildContribution({
          kind: 'merged',
          body: title,
          linkRelationship: 'merged-from',
          accountId: grace.id
        })
      )
    ])
    for (const original of [kettle, teapot]) {
      const frozen = await readIdea(original)
      expect(frozen.mergedIntoTitle).toBe(MERGED_TITLE)
      expect(frozen.contributions.slice(original.contributions.length)).toEqual(
        [
          approval,
          buildContribution({
            kind: 'merged',
            body: MERGED_TITLE,
            linkRelationship: 'merged-into',
            accountId: grace.id
          })
        ]
      )
    }
  })

  it.each([
    [
      'Title',
      {title: ` ${EDITED_MERGED_TITLE} `},
      {
        title: EDITED_MERGED_TITLE,
        coreStatement: REWRITTEN_KETTLE_STATEMENT
      }
    ],
    [
      'Core Statement',
      {coreStatement: ` ${EDITED_MERGED_STATEMENT} `},
      {title: MERGED_TITLE, coreStatement: EDITED_MERGED_STATEMENT}
    ]
  ])(
    'merges with an edited %s and keeps what was proposed',
    async (_, edit, saved) => {
      const proposal = await proposeMerge()

      const response = await approveProposalOverHttp(
        app,
        cookies,
        proposal.id,
        edit
      )

      const approved = {
        title: MERGED_TITLE,
        coreStatement: REWRITTEN_KETTLE_STATEMENT,
        approvedTitle: saved.title,
        approvedCoreStatement: saved.coreStatement
      }
      expect(proposalSchema.parse(response.json())).toMatchObject(approved)
      const merged = await findMergedIdea(saved.title)
      expect(merged.coreStatement).toBe(saved.coreStatement)
      for (const idea of [merged, await readIdea(kettle)]) {
        expect(
          idea.contributions.find(
            ({kind}) => kind === 'merge-proposal-approved'
          )
        ).toMatchObject({body: saved.title, decidedProposal: approved})
      }
    }
  )

  it.each([
    ['blank Title', {title: '  '}],
    ['too long Title', {title: 'a'.repeat(TITLE_MAX_LENGTH + 1)}],
    ['blank Core Statement', {coreStatement: '  '}],
    [
      'too long Core Statement',
      {coreStatement: 'a'.repeat(CORE_STATEMENT_MAX_LENGTH + 1)}
    ]
  ])('refuses a %s and leaves the Proposal open', async (_, edit) => {
    const proposal = await proposeMerge()

    const response = await approveProposalOverHttp(
      app,
      cookies,
      proposal.id,
      edit
    )

    expect(response.statusCode).toBe(400)
    expect(await listProposalsOverMcp(mcp)).toEqual([proposal])
    expect(await listIdeas()).toEqual([kettle, teapot])
  })

  it('merges the Ideas as they stand, after changes that conflict with nothing', async () => {
    const proposal = await proposeMerge()
    await rewriteCoreStatementOverHttp(
      app,
      cookies,
      kettle,
      EDITED_MERGED_STATEMENT
    )
    await addQuestionOverHttp(app, cookies, teapot, {text: KETTLE_QUESTION})

    const response = await approveProposalOverHttp(app, cookies, proposal.id)

    expect(response.statusCode).toBe(200)
    expect(
      (await findMergedIdea(MERGED_TITLE)).questions.map(({text}) => text)
    ).toEqual([KETTLE_QUESTION])
  })

  it('refuses a Title taken meanwhile, names its holder, changes nothing and can be approved with another', async () => {
    const proposal = await proposeMerge()
    const holder = await captureIdeaOverHttp(
      app,
      cookies,
      KETTLE_STATEMENT,
      MERGED_TITLE.toUpperCase()
    )

    const refused = await approveProposalOverHttp(app, cookies, proposal.id)

    expect(refused.statusCode).toBe(409)
    expect(ideaTitleTakenSchema.parse(refused.json()).ideaId).toBe(holder.id)
    expect(await listProposalsOverMcp(mcp)).toEqual([proposal])
    expect(await listIdeas()).toEqual([kettle, teapot, holder])

    const approved = await approveProposalOverHttp(app, cookies, proposal.id, {
      title: EDITED_MERGED_TITLE
    })
    expect(approved.statusCode).toBe(200)
  })

  it('refuses a Title for a Core Statement rewrite, which has none', async () => {
    const rewrite = await proposeCoreStatementOverMcp(
      mcp,
      kettle.id,
      REWRITTEN_KETTLE_STATEMENT
    )

    const response = await approveProposalOverHttp(app, cookies, rewrite.id, {
      title: EDITED_MERGED_TITLE
    })

    expectRefusal(response, 400, 'Proposal without a Title')
    expect(await listProposalsOverMcp(mcp)).toEqual([rewrite])
    expect(await readIdea(kettle)).toEqual(kettle)
  })
})

describe('rejecting a Merge Proposal', () => {
  it('merges nothing and records the reason on every Idea it concerns', async () => {
    const proposal = await proposeMerge()

    const response = await rejectProposalOverHttp(app, cookies, proposal.id, {
      rejectionReason: MERGE_REJECTION_REASON
    })

    expect(response.statusCode).toBe(200)
    expect(proposalSchema.parse(response.json())).toEqual({
      ...proposal,
      state: 'rejected',
      rejectionReason: MERGE_REJECTION_REASON,
      decidingAccountId: grace.id,
      decidingAccountName: 'Grace Hopper',
      decidedAt: expect.any(String) as string
    })
    expect(await listIdeas()).toEqual(
      [kettle, teapot].map((idea) => ({
        ...idea,
        version: idea.version + 1,
        contributions: [
          ...idea.contributions,
          buildContribution({
            kind: 'merge-proposal-rejected',
            body: MERGED_TITLE,
            note: MERGE_REJECTION_REASON,
            accountId: grace.id,
            accountName: 'Grace Hopper',
            decidedProposal: {
              kind: 'merge',
              id: proposal.id,
              originalTitles: [kettle.title, teapot.title],
              title: MERGED_TITLE,
              coreStatement: REWRITTEN_KETTLE_STATEMENT,
              ideaType: 'business',
              reason: MERGE_PROPOSAL_REASON,
              agentName: 'Claude',
              approvedTitle: null,
              approvedCoreStatement: null
            }
          })
        ]
      }))
    )
  })

  it('needs no reason and leaves the other Proposals open', async () => {
    const proposal = await proposeMerge()
    const other = await proposeMerge()

    await rejectProposalOverHttp(app, cookies, proposal.id)

    expect(await listStates()).toEqual({
      [proposal.id]: 'rejected',
      [other.id]: 'open'
    })
    expect((await readIdea(kettle)).contributions.at(-1)).toMatchObject({
      kind: 'merge-proposal-rejected',
      note: null
    })
  })
})

describe('a Merge Proposal turning stale', () => {
  const overtakingChanges = [
    [
      'merged directly',
      async (idea: Idea) =>
        mergeIdeasOverHttp(app, cookies, [idea, await captureIdea()])
    ],
    ['deleted', (idea: Idea) => deleteIdeaOverHttp(app, cookies, idea)],
    [
      'Graduated',
      (idea: Idea) =>
        graduateIdeaOverHttp(app, cookies, idea, KETTLE_REPOSITORY_LINK)
    ],
    [
      'retyped to Other',
      (idea: Idea) => setIdeaTypeOverHttp(app, cookies, idea, 'other')
    ]
  ] as const

  it.each(overtakingChanges)(
    'follows an original that is %s, and can no longer be decided',
    async (_, change) => {
      const ready = await captureReadyIdeaOverHttp(app, cookies)
      const proposal = await proposeMerge([kettle, ready])
      const unrelated = await proposeMerge([kettle, teapot])

      const changed = await change(ready)

      expect(changed.statusCode).toBeLessThan(300)
      expect(await listStates()).toEqual({
        [proposal.id]: 'stale',
        [unrelated.id]: 'open'
      })
      const before = await listIdeas()
      for (const decide of [approveProposalOverHttp, rejectProposalOverHttp]) {
        expectRefusal(
          await decide(app, cookies, proposal.id),
          409,
          'Proposal stale'
        )
      }
      expect(await listIdeas()).toEqual(before)
    }
  )

  it('keeps the Title of a deleted original, in a stale Proposal and in a decided one', async () => {
    const decided = await proposeMerge()
    await rejectProposalOverHttp(app, cookies, decided.id)
    const open = await proposeMerge()
    const title = uniqueTitle()
    await renameIdeaOverHttp(app, cookies, await readIdea(kettle), title)

    await deleteIdeaOverHttp(app, cookies, await readIdea(kettle))

    const originals = [
      {id: null, title},
      {id: teapot.id, title: teapot.title}
    ]
    expect(await listProposalsOverMcp(mcp)).toMatchObject([
      {id: decided.id, state: 'rejected', originals},
      {id: open.id, state: 'stale', originals}
    ])
  })

  it('does not follow another change of Idea Type', async () => {
    const proposal = await proposeMerge()

    await setIdeaTypeOverHttp(app, cookies, kettle, 'creative-work')

    expect(await listProposalsOverMcp(mcp)).toEqual([proposal])
  })

  it('leaves the rewrite Proposals of a Graduated Idea open', async () => {
    const ready = await captureReadyIdeaOverHttp(app, cookies)
    const rewrite = await proposeCoreStatementOverMcp(
      mcp,
      ready.id,
      REWRITTEN_KETTLE_STATEMENT
    )

    await graduateIdeaOverHttp(app, cookies, ready, KETTLE_REPOSITORY_LINK)

    expect(await listStates()).toEqual({[rewrite.id]: 'open'})
  })
})

describe('a Merge', () => {
  it.each([
    ['made directly', () => mergeIdeasOverHttp(app, cookies, [kettle, teapot])],
    [
      'made by approving a Proposal',
      async () =>
        approveProposalOverHttp(app, cookies, (await proposeMerge()).id)
    ]
  ])(
    'that is %s turns every other open Proposal of its originals stale',
    async (_, merge) => {
      const rewrite = await proposeCoreStatementOverMcp(
        mcp,
        kettle.id,
        REWRITTEN_KETTLE_STATEMENT
      )
      const otherMerge = await proposeMerge([teapot, await captureIdea()])
      const unrelated = await proposeCoreStatementOverMcp(
        mcp,
        (await captureIdea()).id,
        REWRITTEN_KETTLE_STATEMENT
      )

      expect((await merge()).statusCode).toBeLessThan(300)

      expect(await listStates()).toMatchObject({
        [rewrite.id]: 'stale',
        [otherMerge.id]: 'stale',
        [unrelated.id]: 'open'
      })
    }
  )
})
