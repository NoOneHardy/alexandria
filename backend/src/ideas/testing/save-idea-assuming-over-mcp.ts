import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import type {Client} from '@modelcontextprotocol/client'

export async function saveIdeaAssumingOverMcp(
  mcp: Client,
  {coreStatement, assumption}: {coreStatement: string; assumption: string}
): Promise<{idea: Idea; assumptionId: string}> {
  const idea = ideaSchema.parse(
    (
      await mcp.callTool({
        name: 'save_idea',
        arguments: {
          coreStatement,
          ideaType: 'software',
          assumptions: [assumption]
        }
      })
    ).structuredContent
  )
  const [assumed] = idea.assumptions
  if (assumed === undefined) throw new Error('save_idea added no Assumption')
  return {idea, assumptionId: assumed.id}
}
