import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import type {Client} from '@modelcontextprotocol/client'
import {uniqueTitle} from './unique-title.ts'

export async function saveIdeaOverMcp(
  mcp: Client,
  coreStatement: string,
  title = uniqueTitle()
): Promise<Idea> {
  return ideaSchema.parse(
    (
      await mcp.callTool({
        name: 'save_idea',
        arguments: {title, coreStatement, ideaType: 'software'}
      })
    ).structuredContent
  )
}
