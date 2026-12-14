import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from './testing/connect-agent-over-mcp.ts'

let app: FastifyInstance

afterEach(async () => {
  await app.close()
})

describe('the tools an Agent gets', () => {
  it('include no way to delete a Problem or an Idea, or to rewrite a Problem or a Core Statement', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)

    const {tools} = await mcp.listTools()

    expect(tools.map(({name}) => name).sort()).toEqual([
      'add_assumption',
      'add_note',
      'add_question',
      'answer_question',
      'create_problem',
      'edit_assumption',
      'edit_question',
      'get_idea',
      'graduate_idea',
      'link_problem',
      'list_ideas',
      'list_problems',
      'move_stage',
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
    await mcp.close()
  })
})
