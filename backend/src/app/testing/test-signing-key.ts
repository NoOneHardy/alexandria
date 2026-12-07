import {generateKeyPairSync} from 'node:crypto'

export const testSigningKey = generateKeyPairSync('rsa', {
  modulusLength: 2048
}).privateKey
