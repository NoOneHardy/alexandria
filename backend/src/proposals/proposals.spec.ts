import {type Account, accountSchema} from '@alexandria/common/account-schema'
import {CORE_STATEMENT_MAX_LENGTH} from '@alexandria/common/core-statement-max-length'
import type {Idea} from '@alexandria/common/idea-schema'
import {problemDetailsSchema} from '@alexandria/common/problem-details-schema'
import {type Proposal, proposalSchema} from '@alexandria/common/proposal-schema'
import {REJECTION_REASON_MAX_LENGTH} from '@alexandria/common/rejection-reason-max-length'
import type {Client} from '@modelcontextprotocol/client'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {buildTestApp} from '../app/testing/build-test-app.ts'
import {connectAgent} from '../auth/authorization-server/testing/connect-agent.ts'
import {logInThroughFake} from '../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../auth/testing/read-session-cookie.ts'
import {addNoteOverHttp} from '../ideas/testing/add-note-over-http.ts'
import {buildContribution} from '../ideas/testing/build-contribution.ts'
import {captureIdeaOverHttp} from '../ideas/testing/capture-idea-over-http.ts'
import {deleteIdeaOverHttp} from '../ideas/testing/delete-idea-over-http.ts'
import {KETTLE_NOTE} from '../ideas/testing/kettle-note.ts'
import {KETTLE_STATEMENT} from '../ideas/testing/kettle-statement.ts'
import {mergeIdeasOverHttp} from '../ideas/testing/merge-ideas-over-http.ts'
import {readIdeaOverHttp} from '../ideas/testing/read-idea-over-http.ts'
import {renameIdeaOverHttp} from '../ideas/testing/rename-idea-over-http.ts'
import {RENAMED_KETTLE_TITLE} from '../ideas/testing/renamed-kettle-title.ts'
import {rewriteCoreStatementOverHttp} from '../ideas/testing/rewrite-core-statement-over-http.ts'
import {REWRITTEN_KETTLE_STATEMENT} from '../ideas/testing/rewritten-kettle-statement.ts'
import {UNKNOWN_IDEA} from '../ideas/testing/unknown-idea.ts'
import {connectMcpClient} from '../mcp/testing/connect-mcp-client.ts'
import {approveProposalOverHttp} from './testing/approve-proposal-over-http.ts'
import {KETTLE_PROPOSAL_REASON} from './testing/kettle-proposal-reason.ts'
import {KETTLE_REJECTION_REASON} from './testing/kettle-rejection-reason.ts'
import {listProposalsOverMcp} from './testing/list-proposals-over-mcp.ts'
import {proposeCoreStatementOverMcp} from './testing/propose-core-statement-over-mcp.ts'
import {rejectProposalOverHttp} from './testing/reject-proposal-over-http.ts'

const EDITED_KETTLE_STATEMENT =
  'A kettle that remembers and brews each person’s tea'
const SECOND_PROPOSED_STATEMENT = 'A kettle that learns how you take tea'
const UNKNOWN_PROPOSAL_ID = 'no-such-proposal'

let app: FastifyInstance
// Ada's Agent proposes, and Grace decides.
let mcp: Client
let cookies: Record<string, string>
let grace: Account
let kettle: Idea

beforeEach(async () => {
  app = buildTestApp({ALLOWED_GITHUB_IDS: '1,2'})
  const {accessToken} = await connectAgent(app, {
    accountId: '1',
    displayName: 'Ada Lovelace'
  })
  mcp = await connectMcpClient(app, accessToken)
  cookies = readSessionCookie(
    await logInThroughFake(app, {id: '2', name: 'Grace Hopper'})
  )
  grace = accountSchema.parse(
    (await app.inject({method: 'GET', url: '/api/me', cookies})).json()
  )
  kettle = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
})

afterEach(async () => {
  vi.useRealTimers()
  await mcp.close()
  await app.close()
})

function propose(
  coreStatement = REWRITTEN_KETTLE_STATEMENT
): Promise<Proposal> {
  return proposeCoreStatementOverMcp(mcp, kettle.id, coreStatement)
}

function readKettle(): Promise<Idea> {
  return readIdeaOverHttp(app, cookies, kettle.id)
}

function listOpenProposals(ideaId: string): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'GET',
    url: `/api/ideas/${ideaId}/proposals`,
    cookies
  })
}

async function listStates(): Promise<[string, string][]> {
  return (await listProposalsOverMcp(mcp)).map(({coreStatement, state}) => [
    coreStatement,
    state
  ])
}

function expectRefusal(
  response: LightMyRequestResponse,
  status: number,
  title: string
): void {
  expect(response.statusCode).toBe(status)
  expect(problemDetailsSchema.parse(response.json())).toMatchObject({title})
}

describe('GET /api/ideas/:ideaId/proposals', () => {
  it('lists the open Proposals of the Idea and leaves the Idea as it was', async () => {
    const other = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    await proposeCoreStatementOverMcp(mcp, other.id, REWRITTEN_KETTLE_STATEMENT)
    const rejected = await propose(SECOND_PROPOSED_STATEMENT)
    await rejectProposalOverHttp(app, cookies, rejected.id)
    const before = await readKettle()
    const open = await propose()

    const response = await listOpenProposals(kettle.id)

    expect(response.statusCode).toBe(200)
    expect(proposalSchema.array().parse(response.json())).toEqual([open])
    expect(await readKettle()).toEqual(before)
  })

  it('refuses an unknown Idea as not found', async () => {
    expectRefusal(
      await listOpenProposals(UNKNOWN_IDEA.id),
      404,
      'Idea not found'
    )
  })
})

describe('GET /api/proposals', () => {
  function listProposals(query = ''): Promise<LightMyRequestResponse> {
    return app.inject({method: 'GET', url: `/api/proposals${query}`, cookies})
  }

  it('lists the open Proposals of every Idea in the order they were made', async () => {
    const other = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    const first = await propose()
    const rejected = await propose(SECOND_PROPOSED_STATEMENT)
    await rejectProposalOverHttp(app, cookies, rejected.id)
    const second = await proposeCoreStatementOverMcp(
      mcp,
      other.id,
      REWRITTEN_KETTLE_STATEMENT
    )

    const response = await listProposals('?state=open')

    expect(response.statusCode).toBe(200)
    expect(proposalSchema.array().parse(response.json())).toEqual([
      first,
      second
    ])
  })

  it('lists every Proposal without a state', async () => {
    const open = await propose()
    const rejected = await propose(SECOND_PROPOSED_STATEMENT)
    await rejectProposalOverHttp(app, cookies, rejected.id)

    const response = await listProposals()

    expect(
      proposalSchema
        .array()
        .parse(response.json())
        .map(({id, state}) => [id, state])
    ).toEqual([
      [open.id, 'open'],
      [rejected.id, 'rejected']
    ])
  })

  it('refuses an unknown state', async () => {
    expect((await listProposals('?state=pending')).statusCode).toBe(400)
  })
})

describe('POST /api/proposals/:proposalId/approve', () => {
  it('rewrites the Core Statement as proposed, attributed to the approving Account with the Agent named', async () => {
    const proposal = await propose()

    const response = await approveProposalOverHttp(app, cookies, proposal.id)

    expect(response.statusCode).toBe(200)
    expect(proposalSchema.parse(response.json())).toEqual({
      ...proposal,
      state: 'approved',
      approvedCoreStatement: REWRITTEN_KETTLE_STATEMENT,
      decidingAccountId: grace.id,
      decidingAccountName: 'Grace Hopper',
      decidedAt: expect.any(String) as string
    })
    const rewritten = await readKettle()
    expect(rewritten).toMatchObject({
      coreStatement: REWRITTEN_KETTLE_STATEMENT,
      version: kettle.version + 1
    })
    expect(rewritten.contributions.slice(kettle.contributions.length)).toEqual([
      buildContribution({
        kind: 'core-statement-proposal-approved',
        body: REWRITTEN_KETTLE_STATEMENT,
        previousBody: KETTLE_STATEMENT,
        accountId: grace.id,
        accountName: 'Grace Hopper',
        decidedProposal: {
          id: proposal.id,
          coreStatement: REWRITTEN_KETTLE_STATEMENT,
          reason: KETTLE_PROPOSAL_REASON,
          agentName: 'Claude'
        }
      })
    ])
  })

  it('rewrites the Core Statement as edited and keeps what was proposed', async () => {
    const proposal = await propose()

    const response = await approveProposalOverHttp(app, cookies, proposal.id, {
      coreStatement: ` ${EDITED_KETTLE_STATEMENT} `
    })

    expect(proposalSchema.parse(response.json())).toMatchObject({
      state: 'approved',
      coreStatement: REWRITTEN_KETTLE_STATEMENT,
      approvedCoreStatement: EDITED_KETTLE_STATEMENT
    })
    const rewritten = await readKettle()
    expect(rewritten.coreStatement).toBe(EDITED_KETTLE_STATEMENT)
    expect(rewritten.contributions.at(-1)).toMatchObject({
      body: EDITED_KETTLE_STATEMENT,
      decidedProposal: {coreStatement: REWRITTEN_KETTLE_STATEMENT}
    })
  })

  it.each([
    ['blank', '   '],
    ['too long', 'a'.repeat(CORE_STATEMENT_MAX_LENGTH + 1)]
  ])(
    'refuses a %s edit and leaves the Proposal open',
    async (_, coreStatement) => {
      const proposal = await propose()

      const response = await approveProposalOverHttp(
        app,
        cookies,
        proposal.id,
        {coreStatement}
      )

      expect(response.statusCode).toBe(400)
      expect(await listProposalsOverMcp(mcp)).toEqual([proposal])
      expect(await readKettle()).toEqual(kettle)
    }
  )

  it('turns the other open Proposals of the Idea stale', async () => {
    const proposal = await propose()
    await propose(SECOND_PROPOSED_STATEMENT)

    await approveProposalOverHttp(app, cookies, proposal.id)

    expect(await listStates()).toEqual([
      [REWRITTEN_KETTLE_STATEMENT, 'approved'],
      [SECOND_PROPOSED_STATEMENT, 'stale']
    ])
  })

  it('keeps the other Proposals open and records the approval when the Core Statement already says it', async () => {
    const proposal = await propose(KETTLE_STATEMENT)
    await propose(SECOND_PROPOSED_STATEMENT)

    await approveProposalOverHttp(app, cookies, proposal.id)

    expect(await listStates()).toEqual([
      [KETTLE_STATEMENT, 'approved'],
      [SECOND_PROPOSED_STATEMENT, 'open']
    ])
    expect((await readKettle()).contributions.at(-1)?.kind).toBe(
      'core-statement-proposal-approved'
    )
  })

  it('approves a Proposal however long it has been open', async () => {
    const proposal = await propose()
    vi.useFakeTimers({
      toFake: ['Date'],
      now: Date.now() + 365 * 24 * 60 * 60 * 1000
    })
    const laterCookies = readSessionCookie(
      await logInThroughFake(app, {id: '2', name: 'Grace Hopper'})
    )

    const response = await approveProposalOverHttp(
      app,
      laterCookies,
      proposal.id
    )

    expect(response.statusCode).toBe(200)
  })
})

describe('POST /api/proposals/:proposalId/reject', () => {
  it('rejects with a reason, keeps the Core Statement and records what was proposed', async () => {
    const proposal = await propose()

    const response = await rejectProposalOverHttp(app, cookies, proposal.id, {
      rejectionReason: ` ${KETTLE_REJECTION_REASON} `
    })

    expect(response.statusCode).toBe(200)
    expect(proposalSchema.parse(response.json())).toEqual({
      ...proposal,
      state: 'rejected',
      rejectionReason: KETTLE_REJECTION_REASON,
      decidingAccountId: grace.id,
      decidingAccountName: 'Grace Hopper',
      decidedAt: expect.any(String) as string
    })
    const unchanged = await readKettle()
    expect(unchanged.coreStatement).toBe(KETTLE_STATEMENT)
    expect(unchanged.contributions.slice(kettle.contributions.length)).toEqual([
      buildContribution({
        kind: 'core-statement-proposal-rejected',
        body: REWRITTEN_KETTLE_STATEMENT,
        note: KETTLE_REJECTION_REASON,
        accountId: grace.id,
        accountName: 'Grace Hopper',
        decidedProposal: {
          id: proposal.id,
          coreStatement: REWRITTEN_KETTLE_STATEMENT,
          reason: KETTLE_PROPOSAL_REASON,
          agentName: 'Claude'
        }
      })
    ])
  })

  it('rejects without a reason and leaves the other Proposals open', async () => {
    const proposal = await propose()
    await propose(SECOND_PROPOSED_STATEMENT)

    const response = await rejectProposalOverHttp(app, cookies, proposal.id)

    expect(proposalSchema.parse(response.json())).toMatchObject({
      state: 'rejected',
      rejectionReason: null
    })
    expect((await readKettle()).contributions.at(-1)).toMatchObject({
      kind: 'core-statement-proposal-rejected',
      note: null
    })
    expect(await listStates()).toEqual([
      [REWRITTEN_KETTLE_STATEMENT, 'rejected'],
      [SECOND_PROPOSED_STATEMENT, 'open']
    ])
  })

  it(`accepts a reason of ${String(REJECTION_REASON_MAX_LENGTH)} characters and refuses a longer one`, async () => {
    const proposal = await propose()
    const longest = 'a'.repeat(REJECTION_REASON_MAX_LENGTH)

    const refused = await rejectProposalOverHttp(app, cookies, proposal.id, {
      rejectionReason: `${longest}a`
    })
    const accepted = await rejectProposalOverHttp(app, cookies, proposal.id, {
      rejectionReason: longest
    })

    expect(refused.statusCode).toBe(400)
    expect(accepted.statusCode).toBe(200)
  })
})

describe('a Proposal that can no longer be decided', () => {
  const decisions = [
    ['approve', approveProposalOverHttp],
    ['reject', rejectProposalOverHttp]
  ] as const

  it.each(
    decisions.flatMap(([first, decideFirst]) =>
      decisions.map(
        ([second, decideAgain]) =>
          [second, first, decideFirst, decideAgain] as const
      )
    )
  )(
    'refuses to %s after a first decision to %s and changes nothing',
    async (_second, _first, decideFirst, decideAgain) => {
      const proposal = await propose()
      await decideFirst(app, cookies, proposal.id)
      const decided = await listProposalsOverMcp(mcp)
      const idea = await readKettle()

      const response = await decideAgain(app, cookies, proposal.id)

      expectRefusal(response, 409, 'Proposal already decided')
      expect(await listProposalsOverMcp(mcp)).toEqual(decided)
      expect(await readKettle()).toEqual(idea)
    }
  )

  it.each(decisions)(
    'refuses to %s a stale one and changes nothing',
    async (_, decide) => {
      const proposal = await propose()
      await rewriteCoreStatementOverHttp(
        app,
        cookies,
        kettle,
        EDITED_KETTLE_STATEMENT
      )
      const idea = await readKettle()

      const response = await decide(app, cookies, proposal.id)

      expectRefusal(response, 409, 'Proposal stale')
      expect(await readKettle()).toEqual(idea)
      expect(await listStates()).toEqual([
        [REWRITTEN_KETTLE_STATEMENT, 'stale']
      ])
    }
  )

  it.each(decisions)(
    'refuses to %s an unknown one as not found',
    async (_, decide) => {
      expectRefusal(
        await decide(app, cookies, UNKNOWN_PROPOSAL_ID),
        404,
        'Proposal not found'
      )
    }
  )
})

describe('turning stale', () => {
  it('follows a direct rewrite, even one that is then undone', async () => {
    await propose()
    await rewriteCoreStatementOverHttp(
      app,
      cookies,
      kettle,
      EDITED_KETTLE_STATEMENT
    )
    await rewriteCoreStatementOverHttp(
      app,
      cookies,
      await readKettle(),
      KETTLE_STATEMENT
    )

    expect(await listStates()).toEqual([[REWRITTEN_KETTLE_STATEMENT, 'stale']])
  })

  it('leaves the Proposals of other Ideas and decided ones alone', async () => {
    const other = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)
    await proposeCoreStatementOverMcp(mcp, other.id, REWRITTEN_KETTLE_STATEMENT)
    const rejected = await propose(SECOND_PROPOSED_STATEMENT)
    await rejectProposalOverHttp(app, cookies, rejected.id)

    await rewriteCoreStatementOverHttp(
      app,
      cookies,
      await readKettle(),
      EDITED_KETTLE_STATEMENT
    )

    expect(await listStates()).toEqual([
      [REWRITTEN_KETTLE_STATEMENT, 'open'],
      [SECOND_PROPOSED_STATEMENT, 'rejected']
    ])
  })

  it('does not follow other changes to the Idea', async () => {
    const proposal = await propose()
    await addNoteOverHttp(app, cookies, kettle, KETTLE_NOTE)
    await renameIdeaOverHttp(
      app,
      cookies,
      await readKettle(),
      RENAMED_KETTLE_TITLE
    )
    await rewriteCoreStatementOverHttp(
      app,
      cookies,
      await readKettle(),
      KETTLE_STATEMENT
    )

    expect(await listProposalsOverMcp(mcp)).toEqual([
      {...proposal, ideaTitle: RENAMED_KETTLE_TITLE}
    ])
    const response = await approveProposalOverHttp(app, cookies, proposal.id)
    expect(response.statusCode).toBe(200)
  })

  it('follows the deletion of the Idea, which keeps every Proposal with the last Title', async () => {
    const rejected = await propose(SECOND_PROPOSED_STATEMENT)
    await rejectProposalOverHttp(app, cookies, rejected.id)
    const open = await propose()
    await renameIdeaOverHttp(
      app,
      cookies,
      await readKettle(),
      RENAMED_KETTLE_TITLE
    )

    const deletion = await deleteIdeaOverHttp(app, cookies, await readKettle())

    expect(deletion.statusCode).toBe(204)
    expect(await listProposalsOverMcp(mcp)).toMatchObject([
      {
        id: rejected.id,
        state: 'rejected',
        ideaId: null,
        ideaTitle: RENAMED_KETTLE_TITLE
      },
      {
        id: open.id,
        state: 'stale',
        ideaId: null,
        ideaTitle: RENAMED_KETTLE_TITLE
      }
    ])
    expectRefusal(
      await approveProposalOverHttp(app, cookies, open.id),
      409,
      'Proposal stale'
    )
  })

  it('does not follow a refused deletion', async () => {
    const proposal = await propose()
    await addNoteOverHttp(app, cookies, kettle, KETTLE_NOTE)

    const deletion = await deleteIdeaOverHttp(app, cookies, kettle)

    expect(deletion.statusCode).toBe(409)
    expect(await listProposalsOverMcp(mcp)).toEqual([proposal])
  })
})

describe('a Merge of an Idea with an open Proposal', () => {
  it('turns the Proposal stale, since the Idea can no longer change', async () => {
    const proposal = await propose()
    const teapot = await captureIdeaOverHttp(app, cookies, KETTLE_STATEMENT)

    await mergeIdeasOverHttp(app, cookies, [kettle, teapot])

    expect(await listStates()).toEqual([[REWRITTEN_KETTLE_STATEMENT, 'stale']])
    expectRefusal(
      await approveProposalOverHttp(app, cookies, proposal.id),
      409,
      'Proposal stale'
    )
  })
})
