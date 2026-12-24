import {z} from 'zod'
import {MODEL_LIMITS} from './model-limits.ts'

const IMAGE_EXTENSIONS = ['EXT_texture_avif', 'EXT_texture_webp']

const attributesSchema = z.record(z.string(), z.number())

const contentSchema = z.object({
  accessors: z.array(z.object({count: z.number()})).default([]),
  bufferViews: z.array(z.object({byteLength: z.number()})).default([]),
  meshes: z
    .array(
      z.object({
        primitives: z.array(
          z.object({
            attributes: attributesSchema,
            indices: z.number().optional(),
            targets: z.array(attributesSchema).default([])
          })
        )
      })
    )
    .default([]),
  nodes: z
    .array(
      z.object({
        mesh: z.number().optional(),
        skin: z.number().optional(),
        extensions: z
          .object({
            EXT_mesh_gpu_instancing: z
              .object({attributes: attributesSchema.default({})})
              .optional()
          })
          .default({})
      })
    )
    .default([]),
  skins: z.array(z.object({joints: z.array(z.number())})).default([]),
  textures: z
    .array(
      z.object({
        source: z.number().optional(),
        extensions: z
          .record(z.string(), z.object({source: z.number().optional()}))
          .default({})
      })
    )
    .default([])
})

type Content = z.infer<typeof contentSchema>

// Counts what three.js' GLTFLoader creates from the model, not what the file
// holds: it allocates room for vertices without data, and copies a buffer view,
// a mesh or an image for each place that uses it.
export function describeHeavyContent(
  gltf: unknown,
  // By the index of the image; one of unknown size is left out.
  imagePixels: ReadonlyMap<number, number>
): string | undefined {
  const content = contentSchema.parse(gltf)
  const {instances, nodesAndPrimitives, joints, accessorElements} =
    countDrawnContent(content)
  const imageUses = countImageUses(content)
  const unmeasured = [...imageUses.keys()].find(
    (image) => !imagePixels.has(image)
  )
  if (unmeasured !== undefined) {
    return `has a texture whose size Alexandria can't read (at /images/${String(unmeasured)}); embed it as PNG, JPEG or WebP`
  }
  return (
    describeExcess(
      accessorElements,
      MODEL_LIMITS.accessorElements,
      'accessor elements, counted for every place that uses them'
    ) ??
    describeExcess(
      instances,
      MODEL_LIMITS.instances,
      'instances, counted for every primitive'
    ) ??
    describeExcess(
      nodesAndPrimitives,
      MODEL_LIMITS.nodesAndPrimitives,
      'nodes and primitives in them, counted for every node'
    ) ??
    describeExcess(
      joints,
      MODEL_LIMITS.joints,
      'joints, counted for every primitive they move'
    ) ??
    describeExcess(
      sum(
        [...imagePixels].map(
          ([image, pixels]) => pixels * Math.max(1, imageUses.get(image) ?? 0)
        )
      ),
      MODEL_LIMITS.imagePixels,
      'image pixels, counted for every texture'
    ) ??
    describeExcess(
      sum(content.bufferViews.map(({byteLength}) => byteLength)),
      MODEL_LIMITS.bufferViewBytes,
      'bytes in its buffer views'
    )
  )
}

function countDrawnContent({
  accessors,
  meshes,
  nodes,
  skins
}: Content): Record<
  'accessorElements' | 'instances' | 'nodesAndPrimitives' | 'joints',
  number
> {
  const countElements = (accessor: number): number =>
    accessors[accessor]?.count ?? 0
  const meshUses = meshes.map(() => 0)
  let instances = 0
  let nodesAndPrimitives = nodes.length
  let joints = 0
  for (const {mesh, skin, extensions} of nodes) {
    if (mesh === undefined) continue
    const primitiveCount = meshes[mesh]?.primitives.length ?? 0
    const instancing = Object.values(
      extensions.EXT_mesh_gpu_instancing?.attributes ?? {}
    )
    const instanceCount = Math.max(0, ...instancing.map(countElements))
    instances += instanceCount * primitiveCount
    if (skin !== undefined) {
      joints += (skins[skin]?.joints.length ?? 0) * primitiveCount
    }
    // A mesh of one primitive becomes the node itself.
    if (primitiveCount > 1) nodesAndPrimitives += primitiveCount
    meshUses[mesh] = (meshUses[mesh] ?? 0) + Math.max(1, instanceCount)
  }

  const accessorUses = accessors.map(() => 0)
  meshes.forEach(({primitives}, mesh) => {
    for (const {attributes, indices, targets} of primitives) {
      const used = [attributes, ...targets].flatMap((group) =>
        Object.values(group)
      )
      if (indices !== undefined) used.push(indices)
      for (const accessor of used) {
        accessorUses[accessor] =
          (accessorUses[accessor] ?? 0) + (meshUses[mesh] ?? 0)
      }
    }
  })
  return {
    accessorElements: sum(
      accessors.map(
        ({count}, accessor) => count * Math.max(1, accessorUses[accessor] ?? 0)
      )
    ),
    instances,
    nodesAndPrimitives,
    joints
  }
}

function countImageUses({textures}: Content): Map<number, number> {
  const uses = new Map<number, number>()
  for (const {source, extensions} of textures) {
    const sources = [
      source,
      ...IMAGE_EXTENSIONS.map((name) => extensions[name]?.source)
    ]
    for (const image of sources) {
      if (image !== undefined) uses.set(image, (uses.get(image) ?? 0) + 1)
    }
  }
  return uses
}

function describeExcess(
  count: number,
  limit: number,
  content: string
): string | undefined {
  return count > limit
    ? `would take too much memory in the browser: it has ${String(count)} ${content}, but a model may have at most ${String(limit)}`
    : undefined
}

function sum(counts: number[]): number {
  return counts.reduce((total, count) => total + count, 0)
}
