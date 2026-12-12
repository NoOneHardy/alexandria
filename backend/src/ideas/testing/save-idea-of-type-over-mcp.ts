import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import type {IdeaType} from '@alexandria/common/idea-type-schema'
import type {Client} from '@modelcontextprotocol/client'
import {KETTLE_STATEMENT} from './kettle-statement.ts'

export async function saveIdeaOfTypeOverMcp(
  mcp: Client,
  {
    title,
    ideaType,
    problemIds = []
  }: {title: string; ideaType: IdeaType; problemIds?: string[]}
): Promise<Idea> {
  return ideaSchema.parse(
    (
      await mcp.callTool({
        name: 'save_idea',
        arguments: {
          title,
          coreStatement: KETTLE_STATEMENT,
          ideaType,
          problemIds
        }
      })
    ).structuredContent
  )
}
