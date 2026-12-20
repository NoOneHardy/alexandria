import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import type {LinkType} from '@alexandria/common/link-type-schema'
import type {Client} from '@modelcontextprotocol/client'

export async function addLinkOverMcp(
  mcp: Client,
  idea: Pick<Idea, 'id' | 'version'>,
  link: {type: LinkType; linkedIdeaId: string}
): Promise<Idea> {
  return ideaSchema.parse(
    (
      await mcp.callTool({
        name: 'add_link',
        arguments: {ideaId: idea.id, version: idea.version, ...link}
      })
    ).structuredContent
  )
}
