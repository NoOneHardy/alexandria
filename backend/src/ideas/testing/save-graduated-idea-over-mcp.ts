import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import type {Client} from '@modelcontextprotocol/client'
import {KETTLE_REPOSITORY_LINK} from './kettle-repository-link.ts'
import {saveReadyIdeaOverMcp} from './save-ready-idea-over-mcp.ts'

export async function saveGraduatedIdeaOverMcp(mcp: Client): Promise<Idea> {
  const ready = await saveReadyIdeaOverMcp(mcp)
  return ideaSchema.parse(
    (
      await mcp.callTool({
        name: 'graduate_idea',
        arguments: {
          ideaId: ready.id,
          link: KETTLE_REPOSITORY_LINK,
          version: ready.version
        }
      })
    ).structuredContent
  )
}
