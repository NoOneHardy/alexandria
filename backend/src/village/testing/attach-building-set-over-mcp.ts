import type {EncodedBuildingModels} from '@alexandria/common/encoded-building-models-schema'
import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import type {Client} from '@modelcontextprotocol/client'

export async function attachBuildingSetOverMcp(
  mcp: Client,
  idea: Pick<Idea, 'id' | 'version'>,
  models: EncodedBuildingModels
): Promise<Idea> {
  return ideaSchema.parse(
    (
      await mcp.callTool({
        name: 'attach_building_set',
        arguments: {ideaId: idea.id, version: idea.version, ...models}
      })
    ).structuredContent
  )
}
