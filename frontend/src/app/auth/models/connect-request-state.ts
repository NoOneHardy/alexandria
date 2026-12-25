import type {ConnectInteraction} from '@alexandria/common/connect-interaction-schema'
import type {ConnectReturnAddress} from '@alexandria/common/connect-return-address-schema'
import type {ConsentChoice} from '@alexandria/common/consent-choice-schema'
import type {ConnectRequestOutcome} from './connect-request-outcome'

export type ConnectRequestState =
  | {step: 'loading'}
  /** Alexandria didn't answer, so nothing is known about the request. */
  | {step: 'unreachable'}
  | ({
      step: 'consent'
      /** The answer on its way to the server. */
      sending: ConsentChoice | null
      /** The last answer never arrived, so it can be sent again. */
      answerNotSent: boolean
    } & Omit<Extract<ConnectInteraction, {prompt: 'consent'}>, 'prompt'>)
  | {
      /** The browser is on its way back to the Agent. */
      step: 'leaving'
      outcome: ConnectRequestOutcome
      agentName: string | null
      returnAddress: ConnectReturnAddress
      /** The Agent's address with the answer in it. */
      destination: string
    }
  | {
      /**
       * The answer reached the server, but the way back to the Agent didn't
       * open. Only going back is left to try: the answer stands.
       */
      step: 'answer-saved'
      answer: ConsentChoice
      agentName: string | null
      returnAddress: ConnectReturnAddress
      /** Going back is being tried again. */
      retrying: boolean
    }
  | {step: 'answered'; answer: ConsentChoice; agentName: string | null}
  /** The request ran out while its consent screen was open. */
  | {step: 'ran-out'; agentName: string | null}
  /** Expired, or started in another browser. */
  | {step: 'no-longer-open'}
