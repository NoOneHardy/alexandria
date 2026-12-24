import {randomUUID} from 'node:crypto'
import {existsSync, mkdirSync, writeFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import type {Client} from '@modelcontextprotocol/client'
import type {FastifyInstance} from 'fastify'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {buildTestApp} from '../app/testing/build-test-app.ts'
import {connectAgent} from '../auth/authorization-server/testing/connect-agent.ts'
import {logInThroughFake} from '../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../auth/testing/read-session-cookie.ts'
import {deleteIdeaOverHttp} from '../ideas/testing/delete-idea-over-http.ts'
import {getIdeaOverMcp} from '../ideas/testing/get-idea-over-mcp.ts'
import {KETTLE_STATEMENT} from '../ideas/testing/kettle-statement.ts'
import {mergeIdeasOverHttp} from '../ideas/testing/merge-ideas-over-http.ts'
import {saveIdeaOverMcp} from '../ideas/testing/save-idea-over-mcp.ts'
import {setIdeaTypeOverHttp} from '../ideas/testing/set-idea-type-over-http.ts'
import {connectMcpClient} from '../mcp/testing/connect-mcp-client.ts'
import {expectRefusal} from '../shared/testing/expect-refusal.ts'
import {makeDatabaseFile} from '../shared/testing/make-database-file.ts'
import {queryDatabaseFile} from '../shared/testing/query-database-file.ts'
import {attachBuildingSetOverMcp} from './testing/attach-building-set-over-mcp.ts'
import {KETTLE_BUILDING_SET} from './testing/kettle-building-set.ts'
import {listStoredModels} from './testing/list-stored-models.ts'
import {readBuildingSetOverHttp} from './testing/read-building-set-over-http.ts'
import {REBUILT_KETTLE_BUILDING_SET} from './testing/rebuilt-kettle-building-set.ts'

let databaseFile: ReturnType<typeof makeDatabaseFile>
let buildingSetsPath: string
let app: FastifyInstance
let mcp: Client
let cookies: Record<string, string>

function startApp(): FastifyInstance {
  // Left out, the setting falls back to the folder beside the database.
  return buildTestApp({
    DATABASE_PATH: databaseFile.databasePath,
    BUILDING_SETS_PATH: undefined
  })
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
