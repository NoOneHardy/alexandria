import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import type {Client} from '@modelcontextprotocol/client'
import {uniqueTitle} from './unique-title.ts'

export async function saveIdeaAskingOverMcp(
  mcp: Client,
  {coreStatement, question}: {coreStatement: string; question: string}
): Promise<{idea: Idea; questionId: string}> {
  const idea = ideaSchema.parse(
    (
      await mcp.callTool({
        name: 'save_idea',
        arguments: {
          title: uniqueTitle(),
          coreStatement,
          ideaType: 'software',
          questions: [question]
        }
      })
    ).structuredContent
  )
  const [asked] = idea.questions
  if (asked === undefined) throw new Error('save_idea added no Question')
  return {idea, questionId: asked.id}
}
