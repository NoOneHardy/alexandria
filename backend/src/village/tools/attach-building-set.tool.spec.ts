import {setTimeout} from 'node:timers/promises'
import {ideaSchema} from '@alexandria/common/idea-schema'
import {whoamiOutputSchema} from '@alexandria/common/whoami-output-schema'
import {afterAll, describe, expect, it, vi} from 'vitest'
import {buildContribution} from '../../ideas/testing/build-contribution.ts'
import {getIdeaOverMcp} from '../../ideas/testing/get-idea-over-mcp.ts'
import {KETTLE_STATEMENT} from '../../ideas/testing/kettle-statement.ts'
import {saveGraduatedIdeaOverMcp} from '../../ideas/testing/save-graduated-idea-over-mcp.ts'
import {saveIdeaOfTypeOverMcp} from '../../ideas/testing/save-idea-of-type-over-mcp.ts'
import {saveIdeaOverMcp} from '../../ideas/testing/save-idea-over-mcp.ts'
import {uniqueTitle} from '../../ideas/testing/unique-title.ts'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {attachBuildingSetOverMcp} from '../testing/attach-building-set-over-mcp.ts'
import {buildGlb} from '../testing/build-glb.ts'
import {buildGlbOfSize} from '../testing/build-glb-of-size.ts'
import {buildPositionAccessor} from '../testing/build-position-accessor.ts'
import {buildGltfOfInstances} from '../testing/build-gltf-of-instances.ts'
import {buildGltfOfNodes} from '../testing/build-gltf-of-nodes.ts'
import {buildGltfOfPixels} from '../testing/build-gltf-of-pixels.ts'
import {buildGltfOfVertices} from '../testing/build-gltf-of-vertices.ts'
import {KETTLE_BUILDING_SET} from '../testing/kettle-building-set.ts'
import {KETTLE_TEXTURE} from '../testing/kettle-texture.ts'
import {listStoredModels} from '../testing/list-stored-models.ts'
import {makeBuildingSetsDirectory} from '../testing/make-building-sets-directory.ts'
import {REBUILT_KETTLE_BUILDING_SET} from '../testing/rebuilt-kettle-building-set.ts'

const KIBIBYTE = 1024
const MEBIBYTE = 1024 * KIBIBYTE

const buildingSetsDirectory = makeBuildingSetsDirectory()
const buildingSetsPath = buildingSetsDirectory.path
const agent = connectAgentOverMcpInHooks('per-file', {
  BUILDING_SETS_PATH: buildingSetsPath
})

afterAll(() => {
  buildingSetsDirectory.remove()
})

function encodeGlb(gltf: Record<string, unknown>): string {
  return buildGlb({gltf}).toString('base64')
}

function buildModelWithMissingBuffer(): string {
  return buildGlb({
    gltf: {buffers: [{byteLength: 4}, {byteLength: 4}]},
    binary: Buffer.alloc(4)
  }).toString('base64')
}

// The image data starts before the header that has to come first.
function buildModelWithBrokenTexture(): string {
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a00000000', 'hex'),
    Buffer.from('IDAT')
  ])
  return buildGlb({
    gltf: {
      buffers: [{byteLength: png.length}],
      bufferViews: [{buffer: 0, byteLength: png.length}],
      images: [{bufferView: 0, mimeType: 'image/png'}]
    },
    binary: png
  }).toString('base64')
}

function buildDeeplyNestedModel(): string {
  const depth = 200_000
  const flat = buildGlb({gltf: {extras: ' '.repeat(2 * depth - 2)}})
  return Buffer.from(
    flat
      .toString('latin1')
      .replace(/" {2,}"/, '['.repeat(depth) + ']'.repeat(depth)),
    'latin1'
  ).toString('base64')
}

// The validator walks the whole loop from each of its nodes.
function buildModelWithNodeLoop(): string {
  const length = 50_000
  return encodeGlb({
    nodes: Array.from({length}, (_, index) => ({
      children: [(index + 1) % length]
    }))
  })
}

// Only the header of the image says how large it is.
function buildWebpOfPixels(width: number, height: number): string {
  const webp = Buffer.from(
    'UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA',
    'base64'
  )
  webp.writeUInt16LE(width, 26)
  webp.writeUInt16LE(height, 28)
  return `data:image/webp;base64,${webp.toString('base64')}`
}

function encodeModelOfBufferViews(viewCount: number): string {
  const byteLength = MEBIBYTE / 2
  return buildGlb({
    gltf: {
      buffers: [{byteLength}],
      bufferViews: Array(viewCount).fill({buffer: 0, byteLength})
    },
    binary: Buffer.alloc(byteLength)
  }).toString('base64')
}

function encodeModelWithAvifTexture(): string {
  const avif = Buffer.from('0000001c667479706176696600000000', 'hex')
  return buildGlb({
    gltf: {
      buffers: [{byteLength: avif.length}],
      bufferViews: [{buffer: 0, byteLength: avif.length}],
      images: [{bufferView: 0, mimeType: 'image/avif'}],
      textures: [{extensions: {EXT_texture_avif: {source: 0}}}],
      extensionsUsed: ['EXT_texture_avif']
    },
    binary: avif
  }).toString('base64')
}

function encodeGlbOfSize(size: number): string {
  return buildGlbOfSize(size).toString('base64')
}

describe('attach_building_set', () => {
  it('gives a Spark a Custom Building Set and attributes it to the Account and the Agent', async () => {
    const {client, mcp} = agent
    const {account} = whoamiOutputSchema.parse(
      (await mcp.callTool({name: 'whoami', arguments: {}})).structuredContent
    )
    const spark = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)

    const result = await mcp.callTool({
      name: 'attach_building_set',
      arguments: {
        ideaId: spark.id,
        version: spark.version,
        ...KETTLE_BUILDING_SET
      }
    })

    expect(result.isError).not.toBe(true)
    const attached = ideaSchema.parse(result.structuredContent)
    expect(attached.version).toBe(spark.version + 1)
    expect(attached.contributions.at(-1)).toEqual(
      buildContribution({
        kind: 'building-set-changed',
        body: 'attached',
        accountId: account.id,
        agentClientId: client.client_id
      })
    )
    expect(listStoredModels(buildingSetsPath, spark.id)).toEqual([
      KETTLE_BUILDING_SET
    ])
  })

  it('replaces the set an Idea has', async () => {
    const {mcp} = agent
    const attached = await attachBuildingSetOverMcp(
      mcp,
      await saveIdeaOverMcp(mcp, KETTLE_STATEMENT),
      KETTLE_BUILDING_SET
    )

    const replaced = await attachBuildingSetOverMcp(
      mcp,
      attached,
      REBUILT_KETTLE_BUILDING_SET
    )

    expect(replaced.version).toBe(attached.version + 1)
    expect(replaced.contributions.at(-1)).toMatchObject({
      kind: 'building-set-changed',
      body: 'replaced',
      agentName: 'Claude'
    })
    expect(listStoredModels(buildingSetsPath, replaced.id)).toEqual([
      REBUILT_KETTLE_BUILDING_SET
    ])
  })

  it('accepts a set for a Graduated Idea', async () => {
    const {mcp} = agent

    const attached = await attachBuildingSetOverMcp(
      mcp,
      await saveGraduatedIdeaOverMcp(mcp),
      KETTLE_BUILDING_SET
    )

    expect(attached.contributions.at(-1)?.kind).toBe('building-set-changed')
  })

  it('accepts a model of exactly 1 MiB in a set of exactly 2 MiB', async () => {
    const {mcp} = agent
    const largestSet = {
      shaped: encodeGlbOfSize(MEBIBYTE),
      ready: encodeGlbOfSize(512 * KIBIBYTE),
      graduated: encodeGlbOfSize(512 * KIBIBYTE)
    }

    const attached = await attachBuildingSetOverMcp(
      mcp,
      await saveIdeaOverMcp(mcp, KETTLE_STATEMENT),
      largestSet
    )

    expect(listStoredModels(buildingSetsPath, attached.id)).toEqual([
      largestSet
    ])
  })

  it.each([
    [
      'with an embedded texture',
      {images: [{uri: KETTLE_TEXTURE, mimeType: 'image/png'}]}
    ],
    [
      'that requires an extension read without a decoder',
      {
        materials: [{extensions: {KHR_materials_unlit: {}}}],
        extensionsUsed: ['KHR_materials_unlit'],
        extensionsRequired: ['KHR_materials_unlit']
      }
    ],
    [
      'with a texture as KTX2 and as PNG',
      {
        images: [{uri: KETTLE_TEXTURE}, {uri: KETTLE_TEXTURE}],
        textures: [{source: 0, extensions: {KHR_texture_basisu: {source: 1}}}],
        extensionsUsed: ['KHR_texture_basisu']
      }
    ],
    [
      'that can do without the Meshopt compression it uses',
      {extensionsUsed: ['EXT_meshopt_compression']}
    ],
    ['of exactly 1,000,000 accessor elements', buildGltfOfVertices(1_000_000)],
    ['of exactly 10,000 instances', buildGltfOfInstances(5000, 2)],
    ['of exactly 2,000 nodes and meshes', buildGltfOfNodes(1000, 1)],
    ['of exactly 4,194,304 pixels', buildGltfOfPixels(2048, 2048)]
  ])('accepts a model %s', async (_, gltf) => {
    const {mcp} = agent
    const models = {...KETTLE_BUILDING_SET, ready: encodeGlb(gltf)}

    const attached = await attachBuildingSetOverMcp(
      mcp,
      await saveIdeaOverMcp(mcp, KETTLE_STATEMENT),
      models
    )

    expect(listStoredModels(buildingSetsPath, attached.id)).toEqual([models])
  })

  it.each<[string, Record<string, unknown>, string[]]>([
    ['without a Shaped model', {shaped: undefined}, ['shaped']],
    ['without a Ready model', {ready: undefined}, ['ready']],
    ['without a Graduated model', {graduated: undefined}, ['graduated']],
    ['with a model that is not base64', {ready: 'not base64!'}, ['ready']],
    [
      'with a model over 1 MiB',
      {ready: encodeGlbOfSize(MEBIBYTE + 4)},
      ['Ready model', '1048580 bytes', '1048576']
    ],
    [
      'over 2 MiB',
      {
        shaped: encodeGlbOfSize(MEBIBYTE),
        ready: encodeGlbOfSize(MEBIBYTE)
      },
      ['set', '2097152']
    ],
    [
      'with a model that is not GLB',
      {graduated: Buffer.from('A drawing of a kettle').toString('base64')},
      ['Graduated model', 'not valid glTF 2.0 binary']
    ],
    [
      'with a model that breaks the glTF schema',
      {shaped: encodeGlb({meshes: [{}]})},
      ['Shaped model', 'not valid glTF 2.0 binary', '/meshes/0']
    ],
    [
      'with a model of glTF 1.0',
      {shaped: encodeGlb({asset: {version: '1.0'}})},
      ['Shaped model', 'not valid glTF 2.0 binary']
    ],
    [
      'with a model whose binary is another file',
      {ready: encodeGlb({buffers: [{uri: 'kettle.bin', byteLength: 4}]})},
      ['Ready model', 'kettle.bin']
    ],
    [
      'with a model whose texture is on the web',
      {ready: encodeGlb({images: [{uri: 'https://example.com/kettle.png'}]})},
      ['Ready model', 'https://example.com/kettle.png']
    ],
    ...[
      'KHR_draco_mesh_compression',
      'EXT_meshopt_compression',
      'KHR_meshopt_compression',
      'KHR_texture_basisu',
      'EXAMPLE_unheard_of'
    ].map((extension): [string, Record<string, unknown>, string[]] => [
      `with a model that requires ${extension}`,
      {
        ready: encodeGlb({
          extensionsUsed: [extension],
          extensionsRequired: [extension]
        })
      },
      ['Ready model', extension]
    ]),
    [
      'with a model that uses Draco compression without requiring it',
      {ready: encodeGlb({extensionsUsed: ['KHR_draco_mesh_compression']})},
      ['Ready model', 'KHR_draco_mesh_compression']
    ],
    [
      'with a model whose texture comes only as KTX2',
      {
        ready: encodeGlb({
          images: [{uri: KETTLE_TEXTURE}],
          textures: [{extensions: {KHR_texture_basisu: {source: 0}}}],
          extensionsUsed: ['KHR_texture_basisu']
        })
      },
      ['Ready model', 'KHR_texture_basisu']
    ],
    [
      'with a model that leaves out the content of a buffer',
      {ready: buildModelWithMissingBuffer()},
      ['Ready model', '/buffers/1']
    ],
    [
      'with a model whose texture makes the validator crash',
      {ready: buildModelWithBrokenTexture()},
      ['Ready model', 'makes the glTF validator fail']
    ],
    [
      'with a model nested too deeply for the validator',
      {ready: buildDeeplyNestedModel()},
      ['Ready model', 'makes the glTF validator fail']
    ],
    [
      'with a model that takes too much memory to check',
      {ready: encodeGlb({accessors: Array(345_000).fill({})})},
      ['Ready model', 'makes the glTF validator fail']
    ],
    [
      'with a small model that declares too many vertices',
      {ready: encodeGlb(buildGltfOfVertices(1_000_001))},
      ['Ready model', '1000001 accessor elements', '1000000']
    ],
    [
      'with a small model that draws the same vertices in too many places',
      {
        ready: encodeGlb({
          ...buildGltfOfVertices(100_001),
          scenes: [{nodes: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]}],
          nodes: Array(10).fill({mesh: 0})
        })
      },
      ['Ready model', '1000010 accessor elements']
    ],
    [
      'with a small model that uses the same vertices for too many morph targets',
      {
        ready: encodeGlb({
          ...buildGltfOfVertices(100_001),
          meshes: [
            {
              primitives: [
                {
                  attributes: {POSITION: 0},
                  indices: 1,
                  targets: Array(9).fill({POSITION: 0})
                }
              ]
            }
          ],
          accessors: [
            buildPositionAccessor(100_001),
            {componentType: 5125, count: 3, type: 'SCALAR'}
          ]
        })
      },
      ['Ready model', '1000013 accessor elements']
    ],
    [
      'with a small model that draws many vertices in many instances',
      {
        ready: encodeGlb({
          ...buildGltfOfInstances(1001),
          accessors: [
            buildPositionAccessor(1000),
            {componentType: 5126, count: 1001, type: 'VEC3'}
          ]
        })
      },
      ['Ready model', '1002001 accessor elements']
    ],
    [
      'with a small model that uses the same indices in too many places',
      {
        ready: encodeGlb({
          ...buildGltfOfNodes(10, 1),
          meshes: [{primitives: [{attributes: {POSITION: 0}, indices: 1}]}],
          accessors: [
            buildPositionAccessor(1),
            {componentType: 5125, count: 100_002, type: 'SCALAR'}
          ]
        })
      },
      ['Ready model', '1000030 accessor elements']
    ],
    [
      'with a small model whose skin moves too many primitives',
      {
        ready: encodeGlb({
          ...buildGltfOfVertices(1),
          scenes: [{nodes: Array.from({length: 102}, (_, index) => index)}],
          nodes: [
            ...Array<object>(101).fill({mesh: 0, skin: 0}),
            {children: Array.from({length: 100}, (_, index) => 102 + index)},
            ...Array<object>(100).fill({})
          ],
          skins: [
            {joints: Array.from({length: 100}, (_, index) => 102 + index)}
          ],
          meshes: [
            {
              primitives: [
                {attributes: {POSITION: 0, JOINTS_0: 1, WEIGHTS_0: 2}}
              ]
            }
          ],
          accessors: [
            buildPositionAccessor(1),
            {componentType: 5121, count: 1, type: 'VEC4'},
            {componentType: 5126, count: 1, type: 'VEC4'}
          ]
        })
      },
      ['Ready model', '10100 joints', '10000']
    ],
    [
      'with a small model that uses a WebP image for too many textures',
      {
        ready: encodeGlb({
          images: [{uri: buildWebpOfPixels(2048, 1024)}],
          textures: Array(3).fill({
            extensions: {EXT_texture_webp: {source: 0}}
          }),
          extensionsUsed: ['EXT_texture_webp']
        })
      },
      ['Ready model', '6291456 image pixels']
    ],
    [
      'with a small model that declares too many instances',
      {ready: encodeGlb(buildGltfOfInstances(5001, 2))},
      ['Ready model', '10002 instances', '10000']
    ],
    [
      'with a small model that declares too many nodes',
      {ready: encodeGlb({nodes: Array(2001).fill({})})},
      ['Ready model', '2001 nodes', '2000']
    ],
    [
      'with a small model whose nodes repeat a mesh of many primitives',
      {ready: encodeGlb(buildGltfOfNodes(100, 20))},
      ['Ready model', '2100 nodes']
    ],
    [
      'with a small model that declares too many image pixels',
      {ready: encodeGlb(buildGltfOfPixels(2049, 2048))},
      ['Ready model', '4196352 image pixels', '4194304']
    ],
    [
      'with a small model that uses an image for too many textures',
      {ready: encodeGlb(buildGltfOfPixels(2048, 1024, 3))},
      ['Ready model', '6291456 image pixels']
    ],
    [
      'with a model whose texture is of unknown size',
      {ready: encodeModelWithAvifTexture()},
      ['Ready model', '/images/0', 'PNG, JPEG or WebP']
    ],
    [
      'with a model whose buffer views repeat its content too often',
      {ready: encodeModelOfBufferViews(33)},
      ['Ready model', '17301504 bytes', '16777216']
    ]
  ])(
    'refuses a set %s and leaves the earlier one as it was',
    async (_, refusedModels, reasons) => {
      const {mcp} = agent
      const attached = await attachBuildingSetOverMcp(
        mcp,
        await saveIdeaOverMcp(mcp, KETTLE_STATEMENT),
        KETTLE_BUILDING_SET
      )
      // On a busy machine the time limit of the check would come before the
      // reason under test.
      vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout']})

      const result = await mcp.callTool({
        name: 'attach_building_set',
        arguments: {
          ideaId: attached.id,
          version: attached.version,
          ...REBUILT_KETTLE_BUILDING_SET,
          ...refusedModels
        }
      })

      expect(result.isError).toBe(true)
      for (const reason of reasons) {
        expect(JSON.stringify(result.content)).toContain(reason)
      }
      expect((await getIdeaOverMcp(mcp, attached.id)).version).toBe(
        attached.version
      )
      expect(listStoredModels(buildingSetsPath, attached.id)).toEqual([
        KETTLE_BUILDING_SET
      ])
    },
    20_000
  )

  it('refuses a model that takes too long to check, answers others meanwhile and then takes the next set', async () => {
    const {app, mcp} = agent
    const spark = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
    const nextSpark = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
    const answers: string[] = []

    const attaching = mcp
      .callTool({
        name: 'attach_building_set',
        arguments: {
          ideaId: spark.id,
          version: spark.version,
          ...KETTLE_BUILDING_SET,
          ready: buildModelWithNodeLoop()
        }
      })
      .finally(() => answers.push('slow set'))
    await setTimeout(1000)
    const attachingNext = attachBuildingSetOverMcp(
      mcp,
      nextSpark,
      KETTLE_BUILDING_SET
    ).finally(() => answers.push('next set'))
    await app.inject('/api/health')
    answers.push('health')
    const result = await attaching
    await attachingNext

    expect(answers).toEqual(['health', 'slow set', 'next set'])
    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain('longer than 5 seconds')
    expect(listStoredModels(buildingSetsPath, spark.id)).toEqual([])
  }, 20_000)

  it('refuses a set while several others wait to be checked, and takes it later', async () => {
    const {mcp} = agent
    const sparks = await Promise.all(
      Array.from({length: 10}, () => saveIdeaOverMcp(mcp, KETTLE_STATEMENT))
    )

    const results = await Promise.all(
      sparks.map(async (spark) => ({
        spark,
        result: await mcp.callTool({
          name: 'attach_building_set',
          arguments: {
            ideaId: spark.id,
            version: spark.version,
            ...KETTLE_BUILDING_SET
          }
        })
      }))
    )

    const refused = results.filter(({result}) => result.isError === true)
    // One in the check and three waiting.
    expect(results.length - refused.length).toBeGreaterThanOrEqual(4)
    const [first] = refused
    if (first === undefined) throw new Error('No set was refused')
    expect(JSON.stringify(first.result.content)).toContain('try again')
    await attachBuildingSetOverMcp(mcp, first.spark, KETTLE_BUILDING_SET)
    expect(listStoredModels(buildingSetsPath, first.spark.id)).toEqual([
      KETTLE_BUILDING_SET
    ])
  }, 20_000)

  it('refuses a stale version and leaves the earlier set as it was', async () => {
    const {mcp} = agent
    const spark = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
    await attachBuildingSetOverMcp(mcp, spark, KETTLE_BUILDING_SET)

    const result = await mcp.callTool({
      name: 'attach_building_set',
      arguments: {
        ideaId: spark.id,
        version: spark.version,
        ...REBUILT_KETTLE_BUILDING_SET
      }
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain('changed since')
    expect(listStoredModels(buildingSetsPath, spark.id)).toEqual([
      KETTLE_BUILDING_SET
    ])
  })

  it('refuses an Other-type Idea and keeps nothing', async () => {
    const {mcp} = agent
    const other = await saveIdeaOfTypeOverMcp(mcp, {
      title: uniqueTitle(),
      ideaType: 'other'
    })

    const result = await mcp.callTool({
      name: 'attach_building_set',
      arguments: {
        ideaId: other.id,
        version: other.version,
        ...KETTLE_BUILDING_SET
      }
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain('of type Other')
    expect(await getIdeaOverMcp(mcp, other.id)).toEqual(other)
    expect(listStoredModels(buildingSetsPath, other.id)).toEqual([])
  })
})
