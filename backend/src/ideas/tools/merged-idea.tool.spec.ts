import {ideaWithOpenProposalsSchema} from '@alexandria/common/idea-with-open-proposals-schema'
import {listIdeasOutputSchema} from '@alexandria/common/list-ideas-output-schema'
import {expect, it} from 'vitest'
import {logInThroughFake} from '../../auth/testing/log-in-through-fake.ts'
import {readSessionCookie} from '../../auth/testing/read-session-cookie.ts'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {ARGUMENTS_BESIDE_THE_IDEA} from '../testing/arguments-beside-the-idea.ts'
import {buildListedIdea} from '../testing/build-listed-idea.ts'
import {KETTLE_STATEMENT} from '../testing/kettle-statement.ts'
import {mergeIdeasOverHttp} from '../testing/merge-ideas-over-http.ts'
import {saveIdeaOverMcp} from '../testing/save-idea-over-mcp.ts'
import {uniqueTitle} from '../testing/unique-title.ts'

const agent = connectAgentOverMcpInHooks('per-file')

async function readIdea(ideaId: string) {
  return ideaWithOpenProposalsSchema.parse(
    (await agent.mcp.callTool({name: 'get_idea', arguments: {ideaId}}))
      .structuredContent
  )
}

async function saveMergedOriginal(newTitle = uniqueTitle()) {
  const {app, mcp} = agent
  const cookies = readSessionCookie(
    await logInThroughFake(app, {id: '1', name: 'Ada'})
  )
  const original = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
  const other = await saveIdeaOverMcp(mcp, KETTLE_STATEMENT)
  await mergeIdeasOverHttp(app, cookies, [original, other], {title: newTitle})
  return readIdea(original.id)
}

it('get_idea shows what an original was merged into', async () => {
  const newTitle = uniqueTitle()

  const original = await saveMergedOriginal(newTitle)

  expect(original).toMatchObject({
    mergedIntoTitle: newTitle,
    links: [{relationship: 'merged-into', linkedIdea: {title: newTitle}}]
  })
})

it('list_ideas shows what an original was merged into', async () => {
  const newTitle = uniqueTitle()
  const original = await saveMergedOriginal(newTitle)

  const result = await agent.mcp.callTool({name: 'list_ideas', arguments: {}})

  const {ideas} = listIdeasOutputSchema.parse(result.structuredContent)
  expect(ideas).toContainEqual({
    ...buildListedIdea(original),
    mergedIntoTitle: newTitle
  })
})

it.each(
  Object.entries(ARGUMENTS_BESIDE_THE_IDEA).filter(
    ([name]) => name !== 'get_idea'
  )
)(
  '%s refuses a merged original and changes nothing',
  async (name, argumentsBesideTheIdea) => {
    const original = await saveMergedOriginal()

    const result = await agent.mcp.callTool({
      name,
      arguments: {
        ideaId: original.id,
        version: original.version,
        ...argumentsBesideTheIdea
      }
    })

    expect(result.isError).toBe(true)
    expect(JSON.stringify(result.content)).toContain('was merged into')
    expect(await readIdea(original.id)).toEqual(original)
  }
)
