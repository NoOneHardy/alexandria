import {afterAll, beforeAll, describe, expect, it} from 'vitest'
import {logInThroughFake} from '../../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../../auth/testing/read-session-cookie.ts'
import {KETTLE_STATEMENT} from '../../ideas/testing/kettle-statement.ts'
import {saveIdeaOverMcp} from '../../ideas/testing/save-idea-over-mcp.ts'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {expectRefusal} from '../../shared/testing/expect-refusal.ts'
import {attachBuildingSetOverMcp} from '../testing/attach-building-set-over-mcp.ts'
import {buildBuildingSet} from '../testing/build-building-set.ts'
import {hashEncodedModel} from '../testing/hash-encoded-model.ts'
import {KETTLE_BUILDING_SET} from '../testing/kettle-building-set.ts'
import {makeBuildingSetsDirectory} from '../testing/make-building-sets-directory.ts'
import {REBUILT_KETTLE_BUILDING_SET} from '../testing/rebuilt-kettle-building-set.ts'

const buildingSetsDirectory = makeBuildingSetsDirectory()
const agent = connectAgentOverMcpInHooks('per-file', {
  BUILDING_SETS_PATH: buildingSetsDirectory.path
})
let cookies: Record<string, string>

beforeAll(async () => {
  cookies = readSessionCookie(
    await logInThroughFake(agent.app, {id: '1', name: 'Ada'})
  )
})

afterAll(() => {
  buildingSetsDirectory.remove()
})

function requestModel(
  modelHash: string,
  requestCookies: Record<string, string> = cookies
) {
  return agent.app.inject({
    method: 'GET',
    url: `/api/building-models/${modelHash}`,
    cookies: requestCookies
  })
}

describe('GET /api/building-models/:modelHash', () => {
  it('serves each model of a set, to be kept by the browser alone', async () => {
    await attachBuildingSetOverMcp(
      agent.mcp,
      await saveIdeaOverMcp(agent.mcp, KETTLE_STATEMENT),
      KETTLE_BUILDING_SET
    )

    for (const model of Object.values(KETTLE_BUILDING_SET)) {
      const response = await requestModel(hashEncodedModel(model))

      expect(response.statusCode).toBe(200)
      expect(response.headers).toMatchObject({
        'content-type': 'model/gltf-binary',
        'cache-control': 'private, max-age=31536000, immutable'
      })
      expect(response.rawPayload.toString('base64')).toBe(model)
    }
  })

  it('refuses a hash no model has', async () => {
    const response = await requestModel(hashEncodedModel('no such model'))

    expectRefusal(response, 404, 'Building model not found')
    expect(response.headers['cache-control']).toBeUndefined()
  })

  it('refuses the hash of a model that was replaced', async () => {
    const idea = await attachBuildingSetOverMcp(
      agent.mcp,
      await saveIdeaOverMcp(agent.mcp, KETTLE_STATEMENT),
      REBUILT_KETTLE_BUILDING_SET
    )
    const replacedHash = hashEncodedModel(REBUILT_KETTLE_BUILDING_SET.ready)
    expect((await requestModel(replacedHash)).statusCode).toBe(200)

    await attachBuildingSetOverMcp(agent.mcp, idea, KETTLE_BUILDING_SET)

    expectRefusal(
      await requestModel(replacedHash),
      404,
      'Building model not found'
    )
  })

  it('refuses a hash whose file is gone', async () => {
    const lostSet = buildBuildingSet('Lost kettle')
    await attachBuildingSetOverMcp(
      agent.mcp,
      await saveIdeaOverMcp(agent.mcp, KETTLE_STATEMENT),
      lostSet
    )

    buildingSetsDirectory.remove()

    expectRefusal(
      await requestModel(hashEncodedModel(lostSet.shaped)),
      404,
      'Building model not found'
    )
  })

  it('refuses a path that holds no hash', async () => {
    expectRefusal(await requestModel('kettle.glb'), 400, 'Bad Request')
  })

  it('refuses a model without a session', async () => {
    const response = await requestModel(
      hashEncodedModel(KETTLE_BUILDING_SET.ready),
      {}
    )

    expectRefusal(response, 401, 'Not logged in')
  })
})
