import {describe, expect, it} from 'vitest'
import {connectAgentOverMcpInHooks} from '../../mcp/testing/connect-agent-over-mcp-in-hooks.ts'
import {ARGUMENTS_BESIDE_THE_IDEA} from '../testing/arguments-beside-the-idea.ts'
import {UNKNOWN_IDEA} from '../testing/unknown-idea.ts'

const agent = connectAgentOverMcpInHooks('per-file')

describe('every tool that takes an Idea', () => {
  it('has arguments here, so the test below covers it', async () => {
    const {mcp} = agent

    const {tools} = await mcp.listTools()

    expect(
      tools
        .filter(({inputSchema}) => 'ideaId' in (inputSchema.properties ?? {}))
        .map(({name}) => name)
        .sort()
    ).toEqual(Object.keys(ARGUMENTS_BESIDE_THE_IDEA).sort())
  })

  it.each(Object.entries(ARGUMENTS_BESIDE_THE_IDEA))(
    '%s refuses an unknown Idea as a tool error',
    async (name, argumentsBesideTheIdea) => {
      const {mcp} = agent

      const result = await mcp.callTool({
        name,
        arguments: {
          ideaId: UNKNOWN_IDEA.id,
          version: UNKNOWN_IDEA.version,
          ...argumentsBesideTheIdea
        }
      })

      expect(result.isError).toBe(true)
      expect(JSON.stringify(result.content)).toContain(
        `No Idea has the id ${UNKNOWN_IDEA.id}`
      )
    }
  )
})
