import {type Account, accountSchema} from '@alexandria/common/account'
import type {FastifyInstance} from 'fastify'
import type {Accounts} from '../modules/accounts/index.ts'
import {actorOf} from './authentication.ts'

export function registerMeRoutes(
  app: FastifyInstance,
  accounts: Accounts,
): void {
  app.get('/api/me', (request): Account => {
    const {id, displayName, avatarUrl} = accounts.currentAccount(
      actorOf(request),
    )
    return accountSchema.parse({id, displayName, avatarUrl})
  })
}
