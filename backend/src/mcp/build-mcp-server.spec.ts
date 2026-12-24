import {describe, expect, it} from 'vitest'
import {connectAgentOverMcpInHooks} from './testing/connect-agent-over-mcp-in-hooks.ts'

const agent = connectAgentOverMcpInHooks('per-file')

describe('the tools an Agent gets', () => {
  it('include no way to delete a Problem or an Idea, to rewrite a Problem or a Core Statement, to Merge Ideas, or to approve or reject a Proposal', async () => {
    const {mcp} = agent

    const {tools} = await mcp.listTools()

    expect(tools.map(({name}) => name).sort()).toEqual([
      'add_assumption',
      'add_link',
      'add_note',
      'add_question',
      'answer_question',
      'attach_building_set',
      'attach_hand_off_brief',
      'create_problem',
      'edit_assumption',
      'edit_question',
      'get_idea',
      'graduate_idea',
      'link_problem',
      'list_ideas',
      'list_problems',
      'list_proposals',
      'move_stage',
      'propose_core_statement',
      'propose_merge',
      'remove_link',
      'rename_idea',
      'rename_problem',
      'reopen_question',
      'revive_idea',
      'save_idea',
      'set_assumption_state',
      'set_first_step',
      'set_idea_type',
      'set_question_blocking',
      'set_scale',
      'shelve_idea',
      'unlink_problem',
      'whoami'
    ])
  })
})
