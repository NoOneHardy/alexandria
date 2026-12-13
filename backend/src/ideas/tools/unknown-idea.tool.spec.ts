import type {FastifyInstance} from 'fastify'
import {afterEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../../app/testing/build-test-app.ts'
import {connectAgentOverMcp} from '../../mcp/testing/connect-agent-over-mcp.ts'
import {KETTLE_ASSUMPTION} from '../testing/kettle-assumption.ts'
import {KETTLE_FIRST_STEP} from '../testing/kettle-first-step.ts'
import {KETTLE_NOTE} from '../testing/kettle-note.ts'
import {KETTLE_QUESTION} from '../testing/kettle-question.ts'
import {KETTLE_REPOSITORY_LINK} from '../testing/kettle-repository-link.ts'
import {KETTLE_TITLE} from '../testing/kettle-title.ts'
import {UNKNOWN_IDEA} from '../testing/unknown-idea.ts'

const ARGUMENTS_BESIDE_THE_IDEA: Record<string, Record<string, unknown>> = {
  get_idea: {},
  rename_idea: {title: KETTLE_TITLE},
  link_problem: {problemId: 'no-such-problem'},
  unlink_problem: {problemId: 'no-such-problem'},
  move_stage: {stage: 'explored'},
  shelve_idea: {},
  revive_idea: {},
  graduate_idea: {link: KETTLE_REPOSITORY_LINK},
  set_idea_type: {ideaType: 'other'},
  set_scale: {scale: 'small'},
  set_first_step: {firstStep: KETTLE_FIRST_STEP},
  add_question: {text: KETTLE_QUESTION},
  edit_question: {questionId: 'no-such-question', text: KETTLE_QUESTION},
  answer_question: {questionId: 'no-such-question', answer: 'Yes'},
  set_question_blocking: {questionId: 'no-such-question', blocking: true},
  reopen_question: {questionId: 'no-such-question'},
  add_note: {text: KETTLE_NOTE},
  add_assumption: {text: KETTLE_ASSUMPTION},
  edit_assumption: {
    assumptionId: 'no-such-assumption',
    text: KETTLE_ASSUMPTION
  },
  set_assumption_state: {assumptionId: 'no-such-assumption', state: 'confirmed'}
}

let app: FastifyInstance

afterEach(async () => {
  await app.close()
})

describe('every tool that takes an Idea', () => {
  it('has arguments here, so the test below covers it', async () => {
    app = buildTestApp()
    const {mcp} = await connectAgentOverMcp(app)

    const {tools} = await mcp.listTools()

    expect(
      tools
        .filter(({inputSchema}) => 'ideaId' in (inputSchema.properties ?? {}))
        .map(({name}) => name)
        .sort()
    ).toEqual(Object.keys(ARGUMENTS_BESIDE_THE_IDEA).sort())
    await mcp.close()
  })

  it.each(Object.entries(ARGUMENTS_BESIDE_THE_IDEA))(
    '%s refuses an unknown Idea as a tool error',
    async (name, argumentsBesideTheIdea) => {
      app = buildTestApp()
      const {mcp} = await connectAgentOverMcp(app)

      const result = await mcp.callTool({
        name,
        arguments: {
          ideaId: UNKNOWN_IDEA.id,
          version: UNKNOWN_IDEA.version,
          ...argumentsBesideTheIdea
        }
      })

      expect(result.isError).toBe(true)
      expect(JSON.stringify(result.content)).toContain(
        `No Idea has the id ${UNKNOWN_IDEA.id}`
      )
      await mcp.close()
    }
  )
})
