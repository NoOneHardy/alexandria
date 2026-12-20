import type {Idea} from '@alexandria/common/idea-schema'
import type {SetAssumptionState} from '@alexandria/common/set-assumption-state-schema'
import type {FastifyInstance, LightMyRequestResponse} from 'fastify'

export function setAssumptionStateOverHttp(
  app: FastifyInstance,
  cookies: Record<string, string>,
  idea: Pick<Idea, 'id' | 'version'>,
  {
    assumptionId,
    state,
    note
  }: Pick<SetAssumptionState, 'assumptionId' | 'state' | 'note'>
): Promise<LightMyRequestResponse> {
  return app.inject({
    method: 'PUT',
    url: `/api/ideas/${idea.id}/assumptions/${assumptionId}/state`,
    cookies,
    payload: {state, note, version: idea.version}
  })
}
