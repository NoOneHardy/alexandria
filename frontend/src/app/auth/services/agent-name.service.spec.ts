import {TestBed} from '@angular/core/testing'
import type {ConnectReturnAddress} from '@alexandria/common/connect-return-address-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {AgentNameService} from './agent-name.service'

function buildWebsite(
  address: string,
  mainDomain: string
): ConnectReturnAddress {
  return {kind: 'website', address, mainDomain}
}

describe('AgentNameService', () => {
  let agentName: AgentNameService

  beforeEach(() => {
    agentName = TestBed.inject(AgentNameService)
  })

  it.each([
    ['Claude', buildWebsite('claude.ai', 'claude.ai')],
    ['claude', buildWebsite('app.Claude.ai', 'Claude.ai')],
    [
      'Research Companion',
      buildWebsite('companion.example', 'companion.example')
    ],
    [
      'Idea-Collector (Preview)',
      buildWebsite('ideacollector.example', 'ideacollector.example')
    ],
    ['The Collector', buildWebsite('my-collector.co.uk', 'my-collector.co.uk')]
  ])('finds that %s fits an address with a word of it', (name, address) => {
    expect(agentName.findDoubt(name, address)).toBeNull()
  })

  it('lets a word of four letters fit as a part of the main domain', () => {
    expect(
      agentName.findDoubt(
        'Mail Agent',
        buildWebsite('fastmail.example', 'fastmail.example')
      )
    ).toBeNull()
  })

  it.each([
    ['Claude Chat', buildWebsite('attacker.chat', 'attacker.chat')],
    ['Cloud Agent', buildWebsite('x.cloud', 'x.cloud')],
    ['Collector UK', buildWebsite('ideas.co.uk', 'ideas.co.uk')]
  ])(
    'doubts %s when its word is only in the public suffix',
    (name, address) => {
      expect(agentName.findDoubt(name, address)).toBe('does-not-fit')
    }
  )

  it('lets a short name fit when it is the whole name of the main domain', () => {
    expect(
      agentName.findDoubt('Zed', buildWebsite('zed.dev', 'zed.dev'))
    ).toBeNull()
  })

  it.each([
    [
      'Claude',
      buildWebsite('claude-ai.login-helper.example', 'login-helper.example')
    ],
    ['Claude', buildWebsite('claude.login.example', 'login.example')],
    ['Research Companion', buildWebsite('agents.example', 'agents.example')]
  ])('doubts %s when no word of it is in the main domain', (name, address) => {
    expect(agentName.findDoubt(name, address)).toBe('does-not-fit')
  })

  it.each([
    ['AI', buildWebsite('daily.example', 'daily.example')],
    ['My AI', buildWebsite('claude.ai', 'claude.ai')],
    ['Zed', buildWebsite('zedmail.example', 'zedmail.example')]
  ])(
    'does not let the short word in %s fit as a mere part of the main domain',
    (name, address) => {
      expect(agentName.findDoubt(name, address)).toBe('does-not-fit')
    }
  )

  it('doubts a name at a website without a main domain, such as an IP address', () => {
    expect(
      agentName.findDoubt('Claude', {
        kind: 'website',
        address: '203.0.113.7',
        mainDomain: null
      })
    ).toBe('does-not-fit')
  })

  it.each([
    {kind: 'device', address: '127.0.0.1:53124', mainDomain: null},
    {
      kind: 'app',
      address: 'com.example.fernschreiber:/connected',
      mainDomain: null
    }
  ] as const)(
    'has no address to compare a name with when the Agent returns to $kind',
    (address) => {
      expect(agentName.findDoubt('Claude', address)).toBeNull()
    }
  )

  it.each([
    buildWebsite('claude.ai', 'claude.ai'),
    {kind: 'device', address: '127.0.0.1:53124', mainDomain: null} as const
  ])('doubts an Agent without a name, wherever it returns to', (address) => {
    expect(agentName.findDoubt(null, address)).toBe('no-name')
  })

  it.each([
    ['Claude', '“Claude”'],
    [null, 'the Agent without a name']
  ])('names the Agent %s in a sentence as %s', (name, quoted) => {
    expect(agentName.quote(name)).toBe(quoted)
  })

  it.each([
    [buildWebsite('app.claude.ai', 'claude.ai'), 'claude.ai'],
    [
      {kind: 'website', address: '203.0.113.7', mainDomain: null},
      '203.0.113.7'
    ],
    [
      {kind: 'device', address: '127.0.0.1:53124', mainDomain: null},
      'this device'
    ],
    [
      {kind: 'app', address: 'fernschreiber://connected', mainDomain: null},
      'an app on this device'
    ]
  ] as const)('names where $address is as "%s"', (returnAddress, place) => {
    expect(agentName.describePlace(returnAddress)).toBe(place)
  })

  it.each([
    ['Claude', '“Claude”'],
    [null, 'The Agent without a name']
  ])('names the Agent %s at the start of a sentence as %s', (name, quoted) => {
    expect(agentName.quoteAtSentenceStart(name)).toBe(quoted)
  })

  it.each([
    ['A name of 24 characters.', true],
    ['A name of 25 characters..', false],
    [null, false]
  ])('finds that the name %s fits on a button: %s', (name, fits) => {
    expect(agentName.fitsOnButton(name)).toBe(fits)
  })
})
