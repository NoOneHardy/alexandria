import type {Signal} from '@angular/core'
import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import type {ConnectReturnAddress} from '@alexandria/common/connect-return-address-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {ConnectRequestService} from '../../services/connect-request.service'
import {ConnectRequestComponent} from './connect-request.component'

interface ConnectRequest {
  nameDoubt: Signal<string | null>
  describedBy: Signal<string>
  connectLabel: Signal<string>
  nameIsVeryLong: Signal<boolean>
  websiteParts: Signal<{
    subdomains: string
    mainDomain: string
    port: string
  } | null>
}

const CLAUDE_ADDRESS: ConnectReturnAddress = {
  kind: 'website',
  address: 'claude.ai',
  mainDomain: 'claude.ai'
}

describe('ConnectRequestComponent', () => {
  let fixture: ComponentFixture<ConnectRequestComponent>
  let connectRequest: ConnectRequest
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    })
    fixture = TestBed.createComponent(ConnectRequestComponent)
    connectRequest = fixture.componentInstance as unknown as ConnectRequest
    http = TestBed.inject(HttpTestingController)
  })

  async function openConsent(
    agentName: string | null,
    returnAddress = CLAUDE_ADDRESS
  ): Promise<void> {
    const started = TestBed.inject(ConnectRequestService).start('uid-1')
    http.expectOne('/connect/uid-1/api/interaction').flush({
      prompt: 'consent',
      agentName,
      accountName: 'Ada',
      returnAddress
    })
    await started
  }

  it.each([
    ['Claude', 'Connect Claude'],
    ['A name of 24 characters.', 'Connect A name of 24 characters.'],
    ['A name of 25 characters..', 'Connect this Agent'],
    [null, 'Connect this Agent']
  ])('labels the button for the name %s "%s"', async (agentName, label) => {
    await openConsent(agentName)

    expect(connectRequest.connectLabel()).toBe(label)
  })

  it.each([
    ['A'.repeat(40), false],
    ['A'.repeat(41), true],
    [null, false]
  ])('finds the name %s very long: %s', async (agentName, veryLong) => {
    await openConsent(agentName)

    expect(connectRequest.nameIsVeryLong()).toBe(veryLong)
  })

  it.each([
    [
      {kind: 'website', address: 'claude.ai', mainDomain: 'claude.ai'},
      {subdomains: '', mainDomain: 'claude.ai', port: ''}
    ],
    [
      {
        kind: 'website',
        address: 'agents.example.co.uk:8443',
        mainDomain: 'example.co.uk'
      },
      {subdomains: 'agents.', mainDomain: 'example.co.uk', port: ':8443'}
    ],
    [
      {
        kind: 'website',
        address: 'example.co.uk.example.co.uk',
        mainDomain: 'example.co.uk'
      },
      {subdomains: 'example.co.uk.', mainDomain: 'example.co.uk', port: ''}
    ],
    [
      {kind: 'website', address: '203.0.113.7', mainDomain: null},
      {subdomains: '', mainDomain: '203.0.113.7', port: ''}
    ],
    [{kind: 'device', address: 'localhost:3000', mainDomain: null}, null]
  ] as const)(
    'sets the main domain of $address apart from the rest',
    async (returnAddress, parts) => {
      await openConsent('Claude', returnAddress)

      expect(connectRequest.websiteParts()).toEqual(parts)
    }
  )

  it('describes the buttons with the address and the summary while the name raises no doubt', async () => {
    await openConsent('Claude')

    expect(connectRequest.nameDoubt()).toBeNull()
    expect(connectRequest.describedBy()).toBe('return-address summary')
  })

  it('describes the buttons with the warning too for an Agent without a name', async () => {
    await openConsent(null)

    expect(connectRequest.describedBy()).toBe(
      'name-doubt return-address summary'
    )
  })

  it('leaves the summary out of the description while it gives way to a failed answer', async () => {
    await openConsent('Claude')
    const decided = TestBed.inject(ConnectRequestService).decide(
      'uid-1',
      'allow'
    )
    http
      .expectOne('/connect/uid-1/api/consent')
      .error(new ProgressEvent('error'))
    await decided

    expect(connectRequest.describedBy()).toBe('return-address')
  })

  it('describes the buttons with the warning first when the name doesn’t fit the address', async () => {
    await openConsent('Claude', {
      kind: 'website',
      address: 'claude-ai.login-helper.example',
      mainDomain: 'login-helper.example'
    })

    expect(connectRequest.nameDoubt()).toBe('does-not-fit')
    expect(connectRequest.describedBy()).toBe(
      'name-doubt return-address summary'
    )
  })
})
