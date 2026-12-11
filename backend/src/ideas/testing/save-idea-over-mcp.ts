import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import type {Client} from '@modelcontextprotocol/client'

export async function saveIdeaOverMcp(
  mcp: Client,
  coreStatement: string
): Promise<Idea> {
  return ideaSchema.parse(
    (
      await mcp.callTool({
        name: 'save_idea',
        arguments: {coreStatement, ideaType: 'software'}
      })
    ).structuredContent
  )
}
