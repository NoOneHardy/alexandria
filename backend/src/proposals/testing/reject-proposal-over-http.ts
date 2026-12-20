import type {RejectProposalBody} from '@alexandria/common/reject-proposal-body-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'

export function rejectProposalOverHttp(
  app: FastifyInstance,
  cookies: Record<string, string>,
  proposalId: string,
  body: RejectProposalBody = {}
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'POST',
    url: `/api/proposals/${proposalId}/reject`,
    cookies,
    payload: body
  })
}
