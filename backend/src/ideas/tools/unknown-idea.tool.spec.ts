import {describe, expect, it} from 'vitest'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {KETTLE_PROPOSAL_REASON} from '../../proposals/testing/kettle-proposal-reason.ts'
import {KETTLE_ASSUMPTION} from '../testing/kettle-assumption.ts'
import {KETTLE_FIRST_STEP} from '../testing/kettle-first-step.ts'
import {KETTLE_NOTE} from '../testing/kettle-note.ts'
import {KETTLE_QUESTION} from '../testing/kettle-question.ts'
import {KETTLE_REPOSITORY_LINK} from '../testing/kettle-repository-link.ts'
import {KETTLE_TITLE} from '../testing/kettle-title.ts'
import {REWRITTEN_KETTLE_STATEMENT} from '../testing/rewritten-kettle-statement.ts'
import {UNKNOWN_IDEA} from '../testing/unknown-idea.ts'

const ARGUMENTS_BESIDE_THE_IDEA: Record<string, Record<string, unknown>> = {
  get_idea: {},
  rename_idea: {title: KETTLE_TITLE},
  link_problem: {problemId: 'no-such-problem'},
  unlink_problem: {problemId: 'no-such-problem'},
  add_link: {type: 'builds-on', linkedIdeaId: 'no-such-linked-idea'},
  remove_link: {linkId: 'no-such-link'},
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
  set_assumption_state: {
    assumptionId: 'no-such-assumption',
    state: 'confirmed'
  },
  propose_core_statement: {
    coreStatement: REWRITTEN_KETTLE_STATEMENT,
    reason: KETTLE_PROPOSAL_REASON
  }
}

const agent = connectAgentOverMcpInHooks('per-file')

describe('every tool that takes an Idea', () => {
  it('has arguments here, so the test below covers it', async () => {
    const {mcp} = agent

    const {tools} = await mcp.listTools()

    expect(
      tools
        .filter(({inputSchema}) => 'ideaId' in (inputSchema.properties ?? {}))
        .map(({name}) => name)
        .sort()
    ).toEqual(Object.keys(ARGUMENTS_BESIDE_THE_IDEA).sort())
  })

  it.each(Object.entries(ARGUMENTS_BESIDE_THE_IDEA))(
    '%s refuses an unknown Idea as a tool error',
    async (name, argumentsBesideTheIdea) => {
      const {mcp} = agent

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
    }
  )
})
