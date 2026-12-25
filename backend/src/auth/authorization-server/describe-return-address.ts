import type {ConnectReturnAddress} from '@alexandria/common/connect-return-address-schema'
import {getDomain} from 'tldts'

const WEB_PROTOCOLS = ['https:', 'http:']
const LOOPBACK_HOSTNAME = /^(localhost|.+\.localhost|127(\.\d+){3}|\[::1\])$/

export function describeReturnAddress(
  redirectUri: string
): ConnectReturnAddress {
  const url = new URL(redirectUri)
  if (!WEB_PROTOCOLS.includes(url.protocol)) {
    url.search = ''
    return {kind: 'app', address: url.href, mainDomain: null}
  }
  if (LOOPBACK_HOSTNAME.test(url.hostname)) {
    return {kind: 'device', address: url.host, mainDomain: null}
  }
  return {
    kind: 'website',
    address: url.host,
    // Private suffixes count: each name under `github.io` has its own owner.
    mainDomain: getDomain(url.hostname, {allowPrivateDomains: true})
  }
}
