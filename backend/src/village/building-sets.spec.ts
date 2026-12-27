import {randomUUID} from 'node:crypto'
import {existsSync, mkdirSync, readdirSync, writeFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {accountSchema} from '@alexandria/common/account-schema'
import {type Idea, ideaSchema} from '@alexandria/common/idea-schema'
import type {LifecycleStage} from '@alexandria/common/lifecycle-stage-schema'
import type {Client} from '@modelcontextprotocol/client'
import type {FastifyInstance} from 'fastify'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {buildTestApp} from '../app/testing/build-test-app.ts'
import {connectAgent} from '../auth/authorization-server/testing/connect-agent.ts'
import {logInThroughFake} from '../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../auth/testing/read-session-cookie.ts'
import {advanceIdeaOverHttp} from '../ideas/testing/advance-idea-over-http.ts'
import {buildContribution} from '../ideas/testing/build-contribution.ts'
import {deleteIdeaOverHttp} from '../ideas/testing/delete-idea-over-http.ts'
import {getIdeaOverMcp} from '../ideas/testing/get-idea-over-mcp.ts'
import {KETTLE_STATEMENT} from '../ideas/testing/kettle-statement.ts'
import {mergeIdeasOverHttp} from '../ideas/testing/merge-ideas-over-http.ts'
import {saveIdeaOverMcp} from '../ideas/testing/save-idea-over-mcp.ts'
import {setIdeaTypeOverHttp} from '../ideas/testing/set-idea-type-over-http.ts'
import {setScaleOverHttp} from '../ideas/testing/set-scale-over-http.ts'
import {shelveIdeaOverHttp} from '../ideas/testing/shelve-idea-over-http.ts'
import {connectMcpClient} from '../mcp/testing/connect-mcp-client.ts'
import {expectRefusal} from '../shared/testing/expect-refusal.ts'
import {makeDatabaseFile} from '../shared/testing/make-database-file.ts'
import {queryDatabaseFile} from '../shared/testing/query-database-file.ts'
import {attachBuildingSetOverMcp} from './testing/attach-building-set-over-mcp.ts'
import {buildGlb} from './testing/build-glb.ts'
import {buildGltfOfInstances} from './testing/build-gltf-of-instances.ts'
import {buildGltfOfNodes} from './testing/build-gltf-of-nodes.ts'
import {buildGltfOfPixels} from './testing/build-gltf-of-pixels.ts'
import {buildGltfOfVertices} from './testing/build-gltf-of-vertices.ts'
import {hashEncodedModel} from './testing/hash-encoded-model.ts'
import {KETTLE_BUILDING_SET} from './testing/kettle-building-set.ts'
import {listStoredModels} from './testing/list-stored-models.ts'
import {readBuildingSetOverHttp} from './testing/read-building-set-over-http.ts'
import {readVillagePlanOverHttp} from './testing/read-village-plan-over-http.ts'
import {REBUILT_KETTLE_BUILDING_SET} from './testing/rebuilt-kettle-building-set.ts'
import {removeBuildingSetOverHttp} from './testing/remove-building-set-over-http.ts'

let databaseFile: ReturnType<typeof makeDatabaseFile>
let buildingSetsPath: string
let app: FastifyInstance
let mcp: Client
let cookies: Record<string, string>

function startApp(
  env: Parameters<typeof buildTestApp>[0] = {},
  options: Parameters<typeof buildTestApp>[1] = {}
): FastifyInstance {
  // Left out, the setting falls back to the folder beside the database.
  return buildTestApp(
    {
      DATABASE_PATH: databaseFile.databasePath,
      BUILDING_SETS_PATH: undefined,
      ...env
    },
    options
  )
}

beforeEach(async () => {
  databaseFile = makeDatabaseFile()
  buildingSetsPath = join(dirname(databaseFile.databasePath), 'building-sets')
  app = startApp()
  mcp = await connectMcpClient(app, (await connectAgent(app)).accessToken)
  cookies = readSessionCookie(
    await logInThroughFake(app, {id: '1', name: 'Ada'})
  )
})

afterEach(async () => {
  await mcp.close()
  await app.close()
  databaseFile.remove()
})

async function saveIdeaWithBuildingSet() {
  return attachBuildingSetOverMcp(
    mcp,
    await saveIdeaOverMcp(mcp, KETTLE_STATEMENT),
    KETTLE_BUILDING_SET
  )
}

describe('the Custom Building Set of an Idea', () => {
  it('names the Agent that handed it in', async () => {
    const idea = await saveIdeaWithBuildingSet()

    expect(await readBuildingSetOverHttp(app, cookies, idea.id)).toEqual({
      agentName: 'Claude'
    })
  })

  it('names the Agent that replaced it', async () => {
    const idea = await saveIdeaWithBuildingSet()
    const {accessToken} = await connectAgent(app, {
      metadata: {client_name: 'Second Agent'}
    })
    const secondMcp = await connectMcpClient(app, accessToken)

    await attachBuildingSetOverMcp(secondMcp, idea, REBUILT_KETTLE_BUILDING_SET)
    await secondMcp.close()

    expect(await readBuildingSetOverHttp(app, cookies, idea.id)).toEqual({
      agentName: 'Second Agent'
    })
  })

  it('is null for an Idea without one', async () => {
    const idea = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)

    expect(await readBuildingSetOverHttp(app, cookies, idea.id)).toBeNull()
  })

  it('is refused for an unknown Idea', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/ideas/no-such-idea/building-set',
      cookies
    })

    expectRefusal(response, 404, 'Idea not found')
  })

  it('stays while the Idea is of type Other', async () => {
    const idea = await saveIdeaWithBuildingSet()

    await setIdeaTypeOverHttp(app, cookies, idea, 'other')

    expect(await readBuildingSetOverHttp(app, cookies, idea.id)).toEqual({
      agentName: 'Claude'
    })
    expect(listStoredModels(buildingSetsPath, idea.id)).toEqual([
      KETTLE_BUILDING_SET
    ])
  })

  it('is not passed on to the new Idea of a Merge', async () => {
    const original = await saveIdeaWithBuildingSet()
    const other = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)

    const response = await mergeIdeasOverHttp(app, cookies, [original, other])

    const {id} = response.json<{id: string}>()
    expect(await readBuildingSetOverHttp(app, cookies, id)).toBeNull()
  })
})

async function saveIdeaWithBuildingSetAt(stage: LifecycleStage): Promise<Idea> {
  return advanceIdeaOverHttp(
    app,
    cookies,
    await saveIdeaWithBuildingSet(),
    stage
  )
}

async function readBuildingOf({id}: Pick<Idea, 'id'>) {
  const {buildings} = await readVillagePlanOverHttp(app, cookies)
  return buildings.find(({ideaId}) => ideaId === id)
}

// Stands in for sets stored before the models were checked against the limits.
function forgetModelHashes(): void {
  queryDatabaseFile(
    databaseFile.databasePath,
    'UPDATE custom_building_sets SET model_hashes = NULL'
  )
}

describe('the Building of an Idea with a Custom Building Set', () => {
  it.each(['shaped', 'ready', 'graduated'] as const)(
    'refers to the %s model at that stage',
    async (stage) => {
      const idea = await saveIdeaWithBuildingSetAt(stage)

      expect((await readBuildingOf(idea))?.modelHash).toBe(
        hashEncodedModel(KETTLE_BUILDING_SET[stage])
      )
    }
  )

  it.each([
    ['spark', 'brick'],
    ['explored', 'construction-site']
  ] as const)('stays standard for a %s', async (stage, form) => {
    const idea = await saveIdeaWithBuildingSetAt(stage)

    expect(await readBuildingOf(idea)).toMatchObject({form, modelHash: null})
  })

  it('refers to no model without a set', async () => {
    const idea = await advanceIdeaOverHttp(
      app,
      cookies,
      await saveIdeaOverMcp(mcp, KETTLE_STATEMENT),
      'ready'
    )

    expect(await readBuildingOf(idea)).toMatchObject({
      form: 'house',
      modelHash: null
    })
  })

  it('keeps the model of the stage it left while the Idea is Shelved', async () => {
    const idea = await saveIdeaWithBuildingSetAt('ready')

    await shelveIdeaOverHttp(app, cookies, idea)

    expect(await readBuildingOf(idea)).toMatchObject({
      shelved: true,
      modelHash: hashEncodedModel(KETTLE_BUILDING_SET.ready)
    })
  })

  it('keeps its model when the Scale changes', async () => {
    const idea = await saveIdeaWithBuildingSetAt('ready')

    await setScaleOverHttp(app, cookies, idea, 'large')

    expect(await readBuildingOf(idea)).toMatchObject({
      form: 'skyscraper',
      modelHash: hashEncodedModel(KETTLE_BUILDING_SET.ready)
    })
  })

  it('refers to the new model after the set is replaced', async () => {
    const idea = await saveIdeaWithBuildingSetAt('shaped')

    await attachBuildingSetOverMcp(mcp, idea, REBUILT_KETTLE_BUILDING_SET)

    expect((await readBuildingOf(idea))?.modelHash).toBe(
      hashEncodedModel(REBUILT_KETTLE_BUILDING_SET.shaped)
    )
  })

  it('is scenery while the Idea is of type Other', async () => {
    const idea = await saveIdeaWithBuildingSetAt('ready')

    const response = await setIdeaTypeOverHttp(app, cookies, idea, 'other')

    expect(ideaSchema.parse(response.json()).ideaType).toBe('other')
    expect(await readBuildingOf(idea)).toMatchObject({
      form: 'scenery',
      modelHash: null
    })
  })

  it('refers to a set stored before the limits only once it is checked, and never to one with a model beyond them', async () => {
    const heavyIdeas: Idea[] = []
    for (const gltf of [
      buildGltfOfVertices(201_326_592),
      buildGltfOfInstances(10_001),
      buildGltfOfNodes(2001, 1),
      buildGltfOfPixels(4096, 4096)
    ]) {
      const idea = await saveIdeaWithBuildingSetAt('ready')
      heavyIdeas.push(idea)
      const setsDirectory = join(buildingSetsPath, idea.id)
      const [setId = ''] = readdirSync(setsDirectory)
      writeFileSync(
        join(setsDirectory, setId, 'graduated.glb'),
        buildGlb({gltf})
      )
    }
    const fit = await saveIdeaWithBuildingSetAt('ready')
    await app.close()
    forgetModelHashes()
    const logLines: string[] = []

    app = startApp(
      {LOG_LEVEL: 'warn'},
      {logStream: {write: (line) => logLines.push(line)}}
    )

    expect((await readBuildingOf(fit))?.modelHash).toBeNull()
    await vi.waitFor(async () => {
      expect((await readBuildingOf(fit))?.modelHash).toBe(
        hashEncodedModel(KETTLE_BUILDING_SET.ready)
      )
    }, 20_000)
    const log = logLines.join('')
    for (const [index, content] of [
      '201326592 accessor elements',
      '10001 instances',
      '2001 nodes',
      '16777216 image pixels'
    ].entries()) {
      const heavy = heavyIdeas[index]
      if (heavy === undefined) throw new Error(`No Idea with ${content}`)
      expect(log).toContain(content)
      expect(log).toContain(heavy.id)
      expect(await readBuildingOf(heavy)).toMatchObject({
        form: 'house',
        modelHash: null
      })
      expect(await readBuildingSetOverHttp(app, cookies, heavy.id)).toEqual({
        agentName: 'Claude'
      })
    }
  }, 40_000)

  it('refers to no model of a stored set that was replaced during its check', async () => {
    const replaced = await saveIdeaWithBuildingSetAt('ready')
    const checkedNext = await saveIdeaWithBuildingSetAt('ready')
    await app.close()
    forgetModelHashes()

    app = startApp()
    queryDatabaseFile(
      databaseFile.databasePath,
      'UPDATE custom_building_sets SET set_id = ? WHERE idea_id = ?',
      randomUUID(),
      replaced.id
    )

    await vi.waitFor(async () => {
      expect((await readBuildingOf(checkedNext))?.modelHash).not.toBeNull()
    }, 15_000)
    expect((await readBuildingOf(replaced))?.modelHash).toBeNull()
  }, 30_000)
})

describe('removing the Custom Building Set of an Idea', () => {
  it('takes the set and its files away, and those of other Ideas stay', async () => {
    const idea = await saveIdeaWithBuildingSet()
    const kept = await saveIdeaWithBuildingSet()

    const response = await removeBuildingSetOverHttp(app, cookies, idea)

    expect(response.statusCode).toBe(200)
    expect(ideaSchema.parse(response.json()).version).toBe(idea.version + 1)
    expect(await readBuildingSetOverHttp(app, cookies, idea.id)).toBeNull()
    expect(existsSync(join(buildingSetsPath, idea.id))).toBe(false)
    expect(await readBuildingSetOverHttp(app, cookies, kept.id)).toEqual({
      agentName: 'Claude'
    })
    expect(listStoredModels(buildingSetsPath, kept.id)).toEqual([
      KETTLE_BUILDING_SET
    ])
  })

  it('is a Contribution of the person', async () => {
    const me = accountSchema.parse(
      (await app.inject({method: 'GET', url: '/api/me', cookies})).json()
    )
    const idea = await saveIdeaWithBuildingSet()

    const response = await removeBuildingSetOverHttp(app, cookies, idea)

    expect(ideaSchema.parse(response.json()).contributions).toEqual([
      ...idea.contributions,
      buildContribution({
        kind: 'building-set-changed',
        body: 'removed',
        accountId: me.id,
        agentClientId: null
      })
    ])
  })

  it.each([
    ['shaped', 'hut'],
    ['ready', 'house'],
    ['graduated', 'mansion']
  ] as const)('gives a %s Idea its default form back', async (stage, form) => {
    const idea = await saveIdeaWithBuildingSetAt(stage)

    await removeBuildingSetOverHttp(app, cookies, idea)

    expect(await readBuildingOf(idea)).toMatchObject({form, modelHash: null})
  })

  it('works while the Idea is of type Other', async () => {
    const retyped = ideaSchema.parse(
      (
        await setIdeaTypeOverHttp(
          app,
          cookies,
          await saveIdeaWithBuildingSet(),
          'other'
        )
      ).json()
    )

    const response = await removeBuildingSetOverHttp(app, cookies, retyped)

    expect(response.statusCode).toBe(200)
    expect(await readBuildingSetOverHttp(app, cookies, retyped.id)).toBeNull()
  })

  it('lets an Agent hand in a new set afterwards', async () => {
    const removed = ideaSchema.parse(
      (
        await removeBuildingSetOverHttp(
          app,
          cookies,
          await saveIdeaWithBuildingSet()
        )
      ).json()
    )

    const attached = await attachBuildingSetOverMcp(
      mcp,
      removed,
      REBUILT_KETTLE_BUILDING_SET
    )

    expect(attached.contributions.at(-1)?.body).toBe('attached')
    expect(listStoredModels(buildingSetsPath, removed.id)).toEqual([
      REBUILT_KETTLE_BUILDING_SET
    ])
  })

  it('is refused for a stale version and leaves the set as it was', async () => {
    const idea = await saveIdeaWithBuildingSet()

    const response = await removeBuildingSetOverHttp(app, cookies, {
      id: idea.id,
      version: idea.version - 1
    })

    expectRefusal(response, 409, 'Version conflict')
    expect(await getIdeaOverMcp(mcp, idea.id)).toEqual(idea)
    expect(await readBuildingSetOverHttp(app, cookies, idea.id)).toEqual({
      agentName: 'Claude'
    })
    expect(listStoredModels(buildingSetsPath, idea.id)).toEqual([
      KETTLE_BUILDING_SET
    ])
  })

  it('is refused for an Idea without a set and changes nothing', async () => {
    const idea = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)

    const response = await removeBuildingSetOverHttp(app, cookies, idea)

    expectRefusal(response, 404, 'Building set not found')
    expect(await getIdeaOverMcp(mcp, idea.id)).toEqual(idea)
  })

  it('is refused for a merged original, which keeps its set', async () => {
    const original = await saveIdeaWithBuildingSet()
    await mergeIdeasOverHttp(app, cookies, [
      original,
      await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
    ])
    const merged = await getIdeaOverMcp(mcp, original.id)

    const response = await removeBuildingSetOverHttp(app, cookies, merged)

    expectRefusal(response, 409, 'Idea merged')
    expect(await readBuildingSetOverHttp(app, cookies, original.id)).toEqual({
      agentName: 'Claude'
    })
    expect(listStoredModels(buildingSetsPath, original.id)).toEqual([
      KETTLE_BUILDING_SET
    ])
  })

  it('is refused for an unknown Idea', async () => {
    const response = await removeBuildingSetOverHttp(app, cookies, {
      id: 'no-such-idea',
      version: 1
    })

    expectRefusal(response, 404, 'Idea not found')
  })
})

describe('the files of a Custom Building Set', () => {
  it('go when the Idea is deleted, and those of other Ideas stay', async () => {
    const deleted = await saveIdeaWithBuildingSet()
    const kept = await saveIdeaWithBuildingSet()

    const response = await deleteIdeaOverHttp(app, cookies, deleted)

    expect(response.statusCode).toBe(204)
    expect(existsSync(join(buildingSetsPath, deleted.id))).toBe(false)
    expect(listStoredModels(buildingSetsPath, kept.id)).toEqual([
      KETTLE_BUILDING_SET
    ])
  })

  it('stay when the deletion is refused', async () => {
    const idea = await saveIdeaWithBuildingSet()

    const response = await deleteIdeaOverHttp(app, cookies, {
      id: idea.id,
      version: idea.version - 1
    })

    expect(response.statusCode).toBe(409)
    expect(listStoredModels(buildingSetsPath, idea.id)).toEqual([
      KETTLE_BUILDING_SET
    ])
  })

  it('leave the Idea without a set when they cannot be written', async () => {
    const idea = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
    mkdirSync(buildingSetsPath)
    writeFileSync(join(buildingSetsPath, idea.id), 'A file in the way')

    const result = await mcp.callTool({
      name: 'attach_building_set',
      arguments: {
        ideaId: idea.id,
        version: idea.version,
        ...KETTLE_BUILDING_SET
      }
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain('could not store')
    expect(JSON.stringify(result.content)).not.toContain(buildingSetsPath)
    expect(await getIdeaOverMcp(mcp, idea.id)).toEqual(idea)
    expect(await readBuildingSetOverHttp(app, cookies, idea.id)).toBeNull()
  })

  it('stay as they were when a replacement cannot be saved', async () => {
    const idea = await saveIdeaWithBuildingSet()
    // Refuses the row once the new files are written.
    queryDatabaseFile(
      databaseFile.databasePath,
      "CREATE TRIGGER refuse_replacement BEFORE UPDATE ON custom_building_sets BEGIN SELECT RAISE(ABORT, 'no space left'); END"
    )

    const result = await mcp.callTool({
      name: 'attach_building_set',
      arguments: {
        ideaId: idea.id,
        version: idea.version,
        ...REBUILT_KETTLE_BUILDING_SET
      }
    })

    expect(result.isError).toBe(true)
    expect(await getIdeaOverMcp(mcp, idea.id)).toEqual(idea)
    expect(listStoredModels(buildingSetsPath, idea.id)).toEqual([
      KETTLE_BUILDING_SET
    ])
  })

  it('that an interrupted change left behind go at the next start, and nothing else does', async () => {
    const idea = await saveIdeaWithBuildingSet()
    const unfinishedSet = join(buildingSetsPath, idea.id, randomUUID())
    const deletedIdea = join(buildingSetsPath, randomUUID())
    const foreignDirectory = join(buildingSetsPath, 'holiday-photos')
    for (const directory of [unfinishedSet, deletedIdea, foreignDirectory]) {
      mkdirSync(directory)
    }
    await app.close()

    app = startApp()

    expect(listStoredModels(buildingSetsPath, idea.id)).toEqual([
      KETTLE_BUILDING_SET
    ])
    expect(existsSync(deletedIdea)).toBe(false)
    expect(existsSync(foreignDirectory)).toBe(true)
  })
})
