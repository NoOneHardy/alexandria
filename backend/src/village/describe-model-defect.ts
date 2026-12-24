import {validateBytes} from 'gltf-validator'
import {z} from 'zod'
import {describeHeavyContent} from './describe-heavy-content.ts'
import {readGlbJson} from './read-glb-json.ts'

const KTX2_TEXTURES = 'KHR_texture_basisu'
const DRACO_COMPRESSION = 'KHR_draco_mesh_compression'

// What three.js' GLTFLoader reads without a decoder of its own, except AVIF,
// whose size the validator can't tell.
const READABLE_EXTENSIONS = [
  'EXT_materials_bump',
  'EXT_mesh_gpu_instancing',
  'EXT_texture_webp',
  'KHR_lights_punctual',
  'KHR_materials_anisotropy',
  'KHR_materials_clearcoat',
  'KHR_materials_diffuse_roughness',
  'KHR_materials_dispersion',
  'KHR_materials_emissive_strength',
  'KHR_materials_ior',
  'KHR_materials_iridescence',
  'KHR_materials_sheen',
  'KHR_materials_specular',
  'KHR_materials_transmission',
  'KHR_materials_unlit',
  'KHR_materials_volume',
  'KHR_mesh_quantization',
  'KHR_texture_transform'
]

const ERROR_SEVERITY = 0

const reportSchema = z.object({
  issues: z.object({
    messages: z.array(
      z.object({
        message: z.string(),
        severity: z.number(),
        pointer: z.string().optional()
      })
    )
  }),
  // Left out when the file can't be parsed at all.
  info: z
    .object({
      extensionsUsed: z.array(z.string()).default([]),
      extensionsRequired: z.array(z.string()).default([]),
      resources: z
        .array(
          z.object({
            pointer: z.string(),
            storage: z.string().optional(),
            uri: z.string().optional(),
            image: z.object({width: z.number(), height: z.number()}).optional()
          })
        )
        .default([])
    })
    .optional()
})

const texturesSchema = z.object({
  textures: z
    .array(
      z.object({
        source: z.number().optional(),
        extensions: z.record(z.string(), z.unknown()).default({})
      })
    )
    .default([])
})

type ValidationReport = z.infer<typeof reportSchema>

// Runs only in a worker: a broken model can make the validator throw outside
// its promise, never finish or take gigabytes of memory.
export async function describeModelDefect(
  model: Buffer
): Promise<string | undefined> {
  const report = reportSchema.parse(
    await validateBytes(model, {
      format: 'glb',
      // A limit would end the validation early and leave out `info`.
      maxIssues: 0,
      writeTimestamp: false
    })
  )
  return (
    describeExternalReference(report) ??
    describeUnreadableExtension(report) ??
    describeFirstError(report) ??
    describeMissingBuffer(report) ??
    describeKtx2OnlyTexture(model) ??
    describeHeavyContent(readGlbJson(model), measureImages(report))
  )
}

function measureImages({info}: ValidationReport): Map<number, number> {
  return new Map(
    info?.resources.flatMap(({pointer, image}) =>
      image === undefined
        ? []
        : [[Number(pointer.split('/').at(-1)), image.width * image.height]]
    )
  )
}

function describeExternalReference({
  info
}: ValidationReport): string | undefined {
  const external = info?.resources.find(({storage}) => storage === 'external')
  return external === undefined
    ? undefined
    : `refers to the external file ${String(external.uri)}; embed everything it needs in the GLB file`
}

function describeUnreadableExtension({
  info
}: ValidationReport): string | undefined {
  const required = info?.extensionsRequired.find(
    (extension) => !READABLE_EXTENSIONS.includes(extension)
  )
  if (required !== undefined) {
    return `requires the glTF extension ${required}, which Alexandria can't read; a model may require only ${READABLE_EXTENSIONS.join(', ')}`
  }
  // GLTFLoader fails without a Draco decoder even when the model could do
  // without the compression.
  return info?.extensionsUsed.includes(DRACO_COMPRESSION) === true
    ? `uses the glTF extension ${DRACO_COMPRESSION}, which Alexandria can't read; export it without Draco compression`
    : undefined
}

function describeFirstError({issues}: ValidationReport): string | undefined {
  const error = issues.messages.find(
    ({severity}) => severity === ERROR_SEVERITY
  )
  if (error === undefined) return undefined
  const place =
    error.pointer === undefined || error.pointer === ''
      ? ''
      : ` (at ${error.pointer})`
  return `is not valid glTF 2.0 binary: ${error.message}${place}`
}

// The validator only notes these two, but GLTFLoader can't load them.
function describeMissingBuffer({info}: ValidationReport): string | undefined {
  const missing = info?.resources.find(
    ({pointer, storage}) =>
      pointer.startsWith('/buffers/') && storage === undefined
  )
  return missing === undefined
    ? undefined
    : `has a buffer without content (at ${missing.pointer}); keep everything in the first buffer`
}

function describeKtx2OnlyTexture(model: Buffer): string | undefined {
  const {textures} = texturesSchema.parse(readGlbJson(model))
  return textures.some(
    ({source, extensions}) =>
      source === undefined && KTX2_TEXTURES in extensions
  )
    ? `has a texture only as KTX2 (${KTX2_TEXTURES}), which Alexandria can't read; embed it as PNG, JPEG or WebP`
    : undefined
}
