import {approveProposalBodySchema} from '@alexandria/common/approve-proposal-body-schema'
import {ideaIdSchema} from '@alexandria/common/idea-id-schema'
import {listProposalsQuerySchema} from '@alexandria/common/list-proposals-query-schema'
import {proposalIdSchema} from '@alexandria/common/proposal-id-schema'
import {type Proposal, proposalSchema} from '@alexandria/common/proposal-schema'
import {rejectProposalBodySchema} from '@alexandria/common/reject-proposal-body-schema'
import type {FastifyPluginCallback} from 'fastify'
import {requireActor} from '../../auth/index.ts'
import type {Proposals} from '../models/proposals.ts'

export const proposalsRoutes: FastifyPluginCallback<{proposals: Proposals}> = (
  app,
  {proposals},
  done
) => {
  app.get('/api/proposals', (request): Proposal[] =>
    proposalSchema
      .array()
      .parse(proposals.list(listProposalsQuerySchema.parse(request.query)))
  )

  app.get('/api/ideas/:ideaId/proposals', (request): Proposal[] => {
    const {ideaId} = ideaIdSchema.parse(request.params)
    return proposalSchema.array().parse(proposals.listOpenForIdea(ideaId))
  })

  app.post('/api/proposals/:proposalId/approve', (request): Proposal => {
    const approval = {
      ...proposalIdSchema.parse(request.params),
      ...approveProposalBodySchema.parse(request.body)
    }
    return proposalSchema.parse(
      proposals.approve(requireActor(request), approval)
    )
  })

  app.post('/api/proposals/:proposalId/reject', (request): Proposal => {
    const rejection = {
      ...proposalIdSchema.parse(request.params),
      ...rejectProposalBodySchema.parse(request.body)
    }
    return proposalSchema.parse(
      proposals.reject(requireActor(request), rejection)
    )
  })
  done()
}
