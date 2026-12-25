import type {ConnectInteraction} from '@alexandria/common/connect-interaction-schema'
import type {ConsentChoice} from '@alexandria/common/consent-choice-schema'

export type ConnectRequestState =
  | {step: 'loading'}
  | ({
      step: 'consent'
      /** The answer on its way to the server. */
      sending: ConsentChoice | null
      /** The last answer never arrived, so it can be sent again. */
      answerNotSent: boolean
    } & Omit<Extract<ConnectInteraction, {prompt: 'consent'}>, 'prompt'>)
  | {step: 'leaving'}
  | {step: 'failed'}
