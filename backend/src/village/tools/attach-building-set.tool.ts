import {attachBuildingSetSchema} from '@alexandria/common/attach-building-set-schema'
import {ideaSchema} from '@alexandria/common/idea-schema'
import type {McpServer} from '@modelcontextprotocol/server'
import type {AgentActor} from '../../shared/models/agent-actor.ts'
import {BUILDING_MODEL_MAX_BYTES} from '../building-model-max-bytes.ts'
import {BUILDING_SET_MAX_BYTES} from '../building-set-max-bytes.ts'
import {formatMebibytes} from '../format-mebibytes.ts'
import {MODEL_LIMITS} from '../model-limits.ts'
import type {BuildingSets} from '../models/building-sets.ts'

export function attachBuildingSetTool(
  server: McpServer,
  actor: AgentActor,
  buildingSets: BuildingSets
): void {
  server.registerTool(
    'attach_building_set',
    {
      title: 'Attach a Custom Building Set to an Idea',
      description: `Give an Idea a Custom Building Set you made: three building models, one each for Shaped, Ready and Graduated, which stand for the Idea in the Village instead of the default forms for those stages. All three are required. An Idea at any stage takes a set, a Spark included, but its Brick and its Construction Site always stay standard, so the set shows from Shaped on. Each model is a glTF 2.0 binary (GLB) file encoded as base64, without line breaks. A model may have at most ${formatMebibytes(BUILDING_MODEL_MAX_BYTES)} and the three together at most ${formatMebibytes(BUILDING_SET_MAX_BYTES)}, measured before the encoding. Everything a model needs has to be inside its file: embedded textures are fine, references to other files are refused. Embed textures as PNG, JPEG or WebP. A model that would take far more memory than its file suggests is refused too: it may have at most ${String(MODEL_LIMITS.accessorElements)} accessor elements, ${String(MODEL_LIMITS.nodesAndPrimitives)} nodes and mesh primitives, ${String(MODEL_LIMITS.instances)} instances, ${String(MODEL_LIMITS.joints)} joints and ${String(MODEL_LIMITS.imagePixels)} image pixels, where a mesh, an accessor, a skin or an image counts again for every place that uses it, and ${formatMebibytes(MODEL_LIMITS.bufferViewBytes)} in its buffer views. Draco, Meshopt and KTX2 compression and any other required extension that needs a decoder of its own are refused as well. Animations are accepted but don't play, and lights are left out. A model is fitted to the Idea's Plot, so its size doesn't matter, only its proportions. Alexandria never generates models itself. An Idea holds one set: attaching again replaces the one attached before, by you or another agent. An Idea of type Other is refused. A refused set changes nothing. Pass the version of the Idea you last read; if the Idea changed since, the set is refused and you should read the Idea again.`,
      inputSchema: attachBuildingSetSchema,
      outputSchema: ideaSchema
    },
    async (set) => {
      const idea = ideaSchema.parse(await buildingSets.attach(actor, set))
      return {
        content: [{type: 'text', text: JSON.stringify(idea)}],
        structuredContent: idea
      }
    }
  )
}
