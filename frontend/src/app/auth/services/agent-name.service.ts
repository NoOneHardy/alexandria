import {Injectable} from '@angular/core'
import type {ConnectReturnAddress} from '@alexandria/common/connect-return-address-schema'
import type {AgentNameDoubt} from '../models/agent-name-doubt'

const WORD_SEPARATORS = /[^\p{L}\p{N}]+/u
// A shorter word is part of too many domains to say anything.
const SHORTEST_TELLING_WORD = 4
const LONGEST_NAME_ON_BUTTON = 24

@Injectable({providedIn: 'root'})
export class AgentNameService {
  /**
   * The Agent as a sentence names it. Its name stands in quotation marks,
   * since it chose that name itself.
   */
  quote(agentName: string | null): string {
    return agentName === null ? 'the Agent without a name' : `“${agentName}”`
  }

  /** The same at the start of a sentence. */
  quoteAtSentenceStart(agentName: string | null): string {
    const quoted = this.quote(agentName)
    return quoted.charAt(0).toUpperCase() + quoted.slice(1)
  }

  /** A longer name is left out of a button, which stays short. */
  fitsOnButton(agentName: string | null): agentName is string {
    return agentName !== null && agentName.length <= LONGEST_NAME_ON_BUTTON
  }

  /** Where an Agent comes from and goes back to, as a sentence names it. */
  describePlace(returnAddress: ConnectReturnAddress): string {
    switch (returnAddress.kind) {
      case 'website':
        return returnAddress.mainDomain ?? returnAddress.address
      case 'device':
        return 'this device'
      case 'app':
        return 'an app on this device'
    }
  }

  /**
   * Whether the name an Agent gave itself deserves a second look. Only a hint:
   * anyone can register an address that holds a well-known name, so a name
   * that fits is not confirmed by that.
   */
  findDoubt(
    agentName: string | null,
    returnAddress: ConnectReturnAddress
  ): AgentNameDoubt | null {
    if (agentName === null) return 'no-name'
    if (returnAddress.kind !== 'website') return null
    // What someone registered: the main domain without its public suffix,
    // which anyone can have, such as the `chat` of `attacker.chat`.
    const [registeredName] =
      returnAddress.mainDomain?.toLowerCase().split('.') ?? []
    if (registeredName === undefined) return 'does-not-fit'
    const fits = agentName
      .toLowerCase()
      .split(WORD_SEPARATORS)
      .some(
        (word) =>
          word === registeredName ||
          (word.length >= SHORTEST_TELLING_WORD &&
            registeredName.includes(word))
      )
    return fits ? null : 'does-not-fit'
  }
}
