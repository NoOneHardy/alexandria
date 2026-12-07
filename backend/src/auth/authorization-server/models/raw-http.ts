import type {IncomingMessage, ServerResponse} from 'node:http'

export interface RawHttp {
  req: IncomingMessage
  res: ServerResponse
}
