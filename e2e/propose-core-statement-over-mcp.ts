import {expect, type Page} from '@playwright/test'
import {callMcpTool} from './call-mcp-tool.ts'

export async function proposeCoreStatementOverMcp(
  page: Page,
  accessToken: string,
  ideaId: string,
  proposed: {coreStatement: string; reason: string}
): Promise<void> {
  const proposal = await callMcpTool(
    page,
    accessToken,
    'propose_core_statement',
    {ideaId, ...proposed}
  )
  expect(proposal).toMatchObject({state: 'open'})
}
