import type {ApproveProposalBody} from '@alexandria/common/approve-proposal-body-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'

export function approveProposalOverHttp(
  app: FastifyInstance,
  cookies: Record<string, string>,
  proposalId: string,
  body: ApproveProposalBody = {}
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'POST',
    url: `/api/proposals/${proposalId}/approve`,
    cookies,
    payload: body
  })
}
