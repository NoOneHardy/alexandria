import type {ConnectInteraction} from '@alexandria/common/connect-interaction-schema'

export type ConnectRequestState =
  | {step: 'loading'}
  | ({step: 'consent'} & Omit<
      Extract<ConnectInteraction, {prompt: 'consent'}>,
      'prompt'
    >)
  | {step: 'leaving'}
  | {step: 'failed'}
