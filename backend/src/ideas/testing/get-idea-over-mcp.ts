import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import type {Client} from '@modelcontextprotocol/client'

export async function getIdeaOverMcp(
  mcp: Client,
  ideaId: string
): Promise<Idea> {
  return ideaSchema.parse(
    (await mcp.callTool({name: 'get_idea', arguments: {ideaId}}))
      .structuredContent
  )
}
