import {type Account, accountSchema} from '@alexandria/common/account-schema'
import type {FastifyPluginCallback} from 'fastify'
import {requireActor} from '../../auth/index.ts'
import type {Accounts} from '../models/accounts.ts'

export const meRoutes: FastifyPluginCallback<{accounts: Accounts}> = (
  app,
  {accounts},
  done
) => {
  app.get('/api/me', (request): Account => {
    const {id, displayName, avatarUrl} = accounts.getCurrentAccount(
      requireActor(request)
    )
    return accountSchema.parse({id, displayName, avatarUrl})
  })
  done()
}
