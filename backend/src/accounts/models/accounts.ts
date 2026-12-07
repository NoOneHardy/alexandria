import type {Actor} from '../../shared/models/actor.ts'
import type {Account} from './account.ts'
import type {UpstreamIdentity} from './upstream-identity.ts'

export interface Accounts {
  recordLogin(identity: UpstreamIdentity): Account
  findAccount(id: string): Account | undefined
  getCurrentAccount(actor: Actor): Account
}
