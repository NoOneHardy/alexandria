import {McpServer} from '@modelcontextprotocol/server'
import {whoamiTool} from '../accounts/index.ts'
import {
  addAssumptionTool,
  addLinkTool,
  addNoteTool,
  addQuestionTool,
  answerQuestionTool,
  attachHandOffBriefTool,
  editAssumptionTool,
  editQuestionTool,
  getIdeaTool,
  graduateTool,
  type Ideas,
  linkProblemTool,
  listIdeasTool,
  moveStageTool,
  removeLinkTool,
  renameIdeaTool,
  reopenQuestionTool,
  reviveTool,
  saveIdeaTool,
  setAssumptionStateTool,
  setFirstStepTool,
  setIdeaTypeTool,
  setQuestionBlockingTool,
  setScaleTool,
  shelveTool,
  unlinkProblemTool
} from '../ideas/index.ts'
import {
  createProblemTool,
  listProblemsTool,
  type Problems,
  renameProblemTool
} from '../problems/index.ts'
import {
  listProposalsTool,
  type Proposals,
  proposeCoreStatementTool,
  proposeMergeTool
} from '../proposals/index.ts'
import {attachBuildingSetTool, type BuildingSets} from '../village/index.ts'
import type {AgentActor} from '../shared/models/agent-actor.ts'

export function buildMcpServer(
  actor: AgentActor,
  {
    ideas,
    problems,
    proposals,
    buildingSets
  }: {
    ideas: Ideas
    problems: Problems
    proposals: Proposals
    buildingSets: BuildingSets
  }
): McpServer {
  const server = new McpServer({name: 'alexandria', version: '1.0.0'})
  whoamiTool(server, actor)
  saveIdeaTool(server, actor, ideas)
  getIdeaTool(server, ideas, proposals)
  listIdeasTool(server, ideas)
  renameIdeaTool(server, actor, ideas)
  linkProblemTool(server, actor, ideas)
  unlinkProblemTool(server, actor, ideas)
  addLinkTool(server, actor, ideas)
  removeLinkTool(server, actor, ideas)
  moveStageTool(server, actor, ideas)
  shelveTool(server, actor, ideas)
  reviveTool(server, actor, ideas)
  graduateTool(server, actor, ideas)
  attachHandOffBriefTool(server, actor, ideas)
  attachBuildingSetTool(server, actor, buildingSets)
  setIdeaTypeTool(server, actor, ideas)
  setScaleTool(server, actor, ideas)
  setFirstStepTool(server, actor, ideas)
  addQuestionTool(server, actor, ideas)
  editQuestionTool(server, actor, ideas)
  answerQuestionTool(server, actor, ideas)
  setQuestionBlockingTool(server, actor, ideas)
  reopenQuestionTool(server, actor, ideas)
  addAssumptionTool(server, actor, ideas)
  addNoteTool(server, actor, ideas)
  editAssumptionTool(server, actor, ideas)
  setAssumptionStateTool(server, actor, ideas)
  createProblemTool(server, problems)
  listProblemsTool(server, problems)
  renameProblemTool(server, problems)
  proposeCoreStatementTool(server, actor, proposals)
  proposeMergeTool(server, actor, proposals)
  listProposalsTool(server, proposals)
  return server
}
