import {describe, expect, it} from 'vitest'
import {logInThroughFake} from '../../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../../auth/testing/read-session-cookie.ts'
import {KETTLE_STATEMENT} from '../../ideas/testing/kettle-statement.ts'
import {REWRITTEN_KETTLE_STATEMENT} from '../../ideas/testing/rewritten-kettle-statement.ts'
import {saveIdeaOverMcp} from '../../ideas/testing/save-idea-over-mcp.ts'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {KETTLE_REJECTION_REASON} from '../testing/kettle-rejection-reason.ts'
import {listProposalsOverMcp} from '../testing/list-proposals-over-mcp.ts'
import {proposeCoreStatementOverMcp} from '../testing/propose-core-statement-over-mcp.ts'
import {rejectProposalOverHttp} from '../testing/reject-proposal-over-http.ts'

const agent = connectAgentOverMcpInHooks('per-test')

describe('list_proposals', () => {
  it('lists every Proposal with its state and rejection reason, or only those in one state', async () => {
    const {app, mcp} = agent
    const kettle = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
    const first = await proposeCoreStatementOverMcp(
      mcp,
      kettle.id,
      REWRITTEN_KETTLE_STATEMENT
    )
    const second = await proposeCoreStatementOverMcp(
      mcp,
      kettle.id,
      REWRITTEN_KETTLE_STATEMENT
    )
    await rejectProposalOverHttp(
      app,
      readSessionCookie(await logInThroughFake(app, {id: '1', name: 'Ada'})),
      first.id,
      {rejectionReason: KETTLE_REJECTION_REASON}
    )

    const all = await listProposalsOverMcp(mcp)
    const open = await listProposalsOverMcp(mcp, {state: 'open'})
    const rejected = await listProposalsOverMcp(mcp, {state: 'rejected'})

    expect(all).toMatchObject([
      {
        id: first.id,
        state: 'rejected',
        rejectionReason: KETTLE_REJECTION_REASON
      },
      {id: second.id, state: 'open', rejectionReason: null}
    ])
    expect(open).toEqual([second])
    expect(rejected.map(({id}) => id)).toEqual([first.id])
  })
})
