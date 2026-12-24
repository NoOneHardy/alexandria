import {createHash} from 'node:crypto'

export function hashEncodedModel(encodedModel: string): string {
  return createHash('sha256')
    .update(Buffer.from(encodedModel, 'base64'))
    .digest('hex')
}
