import type {ConnectReturnAddress} from '@alexandria/common/connect-return-address-schema'

/** The Agent whose Connect Request waits behind the login page. */
export interface WaitingAgent {
  /** The name the Agent gave itself, or null when it gave none. */
  name: string | null
  returnAddress: ConnectReturnAddress
}
