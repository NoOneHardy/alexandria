import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import {problemSchema} from '@alexandria/common/problem-schema'
import type {Client} from '@modelcontextprotocol/client'
import {KETTLE_PROBLEM} from '../../problems/testing/kettle-problem.ts'
import {KETTLE_FIRST_STEP} from './kettle-first-step.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {uniqueTitle} from './unique-title.ts'

export async function saveReadyIdeaOverMcp(mcp: Client): Promise<Idea> {
  async function callIdeaTool(
    name: string,
    idea: Idea,
    change: Record<string, unknown> = {}
  ): Promise<Idea> {
    return ideaSchema.parse(
      (
        await mcp.callTool({
          name,
          arguments: {ideaId: idea.id, version: idea.version, ...change}
        })
      ).structuredContent
    )
  }

  const problem = problemSchema.parse(
    (
      await mcp.callTool({
        name: 'create_problem',
        arguments: {statement: KETTLE_PROBLEM}
      })
    ).structuredContent
  )
  let idea = ideaSchema.parse(
    (
      await mcp.callTool({
        name: 'save_idea',
        arguments: {
          title: uniqueTitle(),
          coreStatement: KETTLE_STATEMENT,
          ideaType: 'software',
          problemIds: [problem.id]
        }
      })
    ).structuredContent
  )
  idea = await callIdeaTool('move_stage', idea, {stage: 'explored'})
  idea = await callIdeaTool('set_scale', idea, {scale: 'small'})
  idea = await callIdeaTool('move_stage', idea, {stage: 'shaped'})
  idea = await callIdeaTool('set_first_step', idea, {
    firstStep: KETTLE_FIRST_STEP
  })
  return callIdeaTool('move_stage', idea, {stage: 'ready'})
}
