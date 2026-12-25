import {LiveAnnouncer} from '@angular/cdk/a11y'
import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import type {ConnectReturnAddress} from '@alexandria/common/connect-return-address-schema'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import type {ConnectRequestOutcome} from '../../models/connect-request-outcome'
import type {ConnectRequestState} from '../../models/connect-request-state'
import {ConnectRequestProgressComponent} from './connect-request-progress.component'

interface ConnectRequestProgress {
  takesLong: Signal<boolean>
  deadEnd: Signal<boolean>
  tabLeftOpen: Signal<{
    result: string
    hint: string
    reopenLabel: string | null
  } | null>
  heading: Signal<string>
  place: Signal<string>
  continueLabel: Signal<string>
}

const CLAUDE_ADDRESS: ConnectReturnAddress = {
  kind: 'website',
  address: 'app.claude.ai',
  mainDomain: 'claude.ai'
}
const THIS_DEVICE: ConnectReturnAddress = {
  kind: 'device',
  address: '127.0.0.1:53124',
  mainDomain: null
}
const FERNSCHREIBER_LINK: ConnectReturnAddress = {
  kind: 'app',
  address: 'fernschreiber://connected',
  mainDomain: null
}
const FERNSCHREIBER_DESTINATION = 'fernschreiber://connected?code=c1'

describe('ConnectRequestProgressComponent', () => {
  let fixture: ComponentFixture<ConnectRequestProgressComponent>
  let end: ConnectRequestProgress
  const announce = vi.fn<(message: string) => Promise<void>>()

  beforeEach(() => {
    vi.useFakeTimers()
    announce.mockReset().mockResolvedValue()
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {provide: LiveAnnouncer, useValue: {announce}}
      ]
    })
    fixture = TestBed.createComponent(ConnectRequestProgressComponent)
    end = fixture.componentInstance as unknown as ConnectRequestProgress
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  function show(state: ConnectRequestState): void {
    fixture.componentRef.setInput('state', state)
    TestBed.tick()
  }

  function leave(
    outcome: ConnectRequestOutcome,
    agentName: string | null = 'Claude',
    returnAddress = CLAUDE_ADDRESS
  ): void {
    show({
      step: 'leaving',
      outcome,
      agentName,
      returnAddress,
      destination:
        returnAddress.kind === 'app'
          ? FERNSCHREIBER_DESTINATION
          : 'https://app.claude.ai/callback?code=c1'
    })
  }

  it('says after three seconds that opening takes longer than usual', () => {
    show({step: 'loading'})

    expect(end.heading()).toBe('Opening the Connect Request')
    vi.advanceTimersByTime(2999)
    expect(end.takesLong()).toBe(false)
    vi.advanceTimersByTime(1)
    expect(end.takesLong()).toBe(true)
  })

  it('starts counting again when the request is opened again', () => {
    show({step: 'loading'})
    vi.advanceTimersByTime(3000)

    show({step: 'unreachable'})
    show({step: 'loading'})

    expect(end.takesLong()).toBe(false)
    vi.advanceTimersByTime(3000)
    expect(end.takesLong()).toBe(true)
  })

  it.each([
    ['allow', 'Claude', 'You allowed “Claude”'],
    ['deny', 'Claude', '“Claude” was not connected'],
    ['already', 'Claude', '“Claude” is already connected'],
    ['allow', null, 'You allowed the Agent without a name'],
    ['deny', null, 'The Agent without a name was not connected'],
    ['already', null, 'The Agent without a name is already connected']
  ] as const)(
    'heads the way back after %s for the Agent %s with "%s"',
    (outcome, agentName, heading) => {
      leave(outcome, agentName)

      expect(end.heading()).toBe(heading)
    }
  )

  it.each([
    [CLAUDE_ADDRESS, 'claude.ai', 'Continue to claude.ai'],
    [
      {kind: 'website', address: '203.0.113.7', mainDomain: null},
      '203.0.113.7',
      'Continue to 203.0.113.7'
    ],
    [THIS_DEVICE, 'this device', 'Continue to the Agent'],
    [FERNSCHREIBER_LINK, 'an app on this device', 'Continue to the Agent']
  ] as const)(
    'names where the browser is going for $kind $address',
    (returnAddress, place, continueLabel) => {
      leave('allow', 'Claude', returnAddress)

      expect(end.place()).toBe(place)
      expect(end.continueLabel()).toBe(continueLabel)
    }
  )

  it('offers to continue by hand, and says so aloud, when going back takes three seconds', () => {
    leave('allow')

    vi.advanceTimersByTime(2999)
    expect(end.takesLong()).toBe(false)
    expect(announce).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)

    expect(end.takesLong()).toBe(true)
    expect(announce).toHaveBeenCalledWith(
      'It takes longer than usual. You can continue yourself.'
    )
  })

  it('stays as an open tab only for an app with a link of its own', () => {
    leave('allow', 'Fernschreiber', FERNSCHREIBER_LINK)
    expect(end.tabLeftOpen()).not.toBeNull()

    leave('allow', 'Claude', THIS_DEVICE)
    expect(end.tabLeftOpen()).toBeNull()

    leave('allow')
    expect(end.tabLeftOpen()).toBeNull()
  })

  it('never offers to continue by hand in a tab left open', () => {
    leave('allow', 'Fernschreiber', FERNSCHREIBER_LINK)

    vi.advanceTimersByTime(3000)

    expect(end.takesLong()).toBe(false)
    expect(announce).not.toHaveBeenCalled()
  })

  it.each([
    ['Fernschreiber', 'Open Fernschreiber again'],
    ['A name of 24 characters.', 'Open A name of 24 characters. again'],
    ['A name of 25 characters..', 'Open the app again'],
    [null, 'Open the app again']
  ])('labels the button for the app %s "%s"', (agentName, label) => {
    leave('allow', agentName, FERNSCHREIBER_LINK)

    expect(end.tabLeftOpen()?.reopenLabel).toBe(label)
  })

  it.each(['allow', 'already'] as const)(
    'says in the open tab that the app finishes connecting: %s',
    (outcome) => {
      leave(outcome, 'Fernschreiber', FERNSCHREIBER_LINK)

      expect(end.tabLeftOpen()).toEqual({
        result: 'The app should be open again and finish connecting there.',
        hint: 'Did it not open? Open it again, or start again from the Agent.',
        reopenLabel: 'Open Fernschreiber again'
      })
    }
  )

  it('says in the open tab that the app got no access after a refusal', () => {
    leave('deny', 'Fernschreiber', FERNSCHREIBER_LINK)

    expect(end.tabLeftOpen()).toEqual({
      result: 'It got no access to Alexandria.',
      hint: 'The Agent waits for this answer. If it didn’t open, open it again.',
      reopenLabel: 'Open Fernschreiber again'
    })
  })

  it.each(['allow', 'already'] as const)(
    "takes the app's link away after 60 seconds, when its code has run out: %s",
    (outcome) => {
      leave(outcome, 'Fernschreiber', FERNSCHREIBER_LINK)

      vi.advanceTimersByTime(59_999)
      TestBed.tick()
      expect(end.tabLeftOpen()?.reopenLabel).toBe('Open Fernschreiber again')
      vi.advanceTimersByTime(1)
      TestBed.tick()

      expect(end.tabLeftOpen()).toEqual({
        result: 'The app should be open again and finish connecting there.',
        hint: 'Did it not open? Its link lasted 60 seconds and no longer works. Start again from the Agent.',
        reopenLabel: null
      })
    }
  )

  it("keeps the app's link of a refusal, which holds no code", () => {
    leave('deny', 'Fernschreiber', FERNSCHREIBER_LINK)

    vi.advanceTimersByTime(600_000)
    TestBed.tick()

    expect(end.tabLeftOpen()).toMatchObject({
      hint: 'The Agent waits for this answer. If it didn’t open, open it again.',
      reopenLabel: 'Open Fernschreiber again'
    })
  })

  it.each([
    [{step: 'loading'}, false],
    [{step: 'unreachable'}, true],
    [{step: 'no-longer-open'}, true],
    [{step: 'ran-out', agentName: 'Claude'}, true],
    [{step: 'answered', answer: 'allow', agentName: 'Claude'}, true]
  ] as const)('marks $step as a dead end: %s', (state, deadEnd) => {
    show(state)

    expect(end.deadEnd()).toBe(deadEnd)
  })

  it('keeps the lively street while the browser goes back to the Agent', () => {
    leave('allow')

    expect(end.deadEnd()).toBe(false)
  })

  it.each([
    [{step: 'unreachable'}, 'Alexandria doesn’t answer'],
    [{step: 'no-longer-open'}, 'This Connect Request is no longer open'],
    [
      {step: 'ran-out', agentName: 'Claude'},
      'This Connect Request is no longer open'
    ],
    [
      {step: 'answered', answer: 'deny', agentName: 'Claude'},
      'You already answered this request'
    ],
    [
      {
        step: 'answer-saved',
        answer: 'allow',
        agentName: 'Claude',
        returnAddress: CLAUDE_ADDRESS,
        retrying: false
      },
      'Your answer is saved'
    ]
  ] as const)('heads $step with "%s"', (state, heading) => {
    show(state)

    expect(end.heading()).toBe(heading)
  })

  it('names where the way back didn’t open once the answer is saved, and waits for nothing', () => {
    show({
      step: 'answer-saved',
      answer: 'deny',
      agentName: 'Claude',
      returnAddress: CLAUDE_ADDRESS,
      retrying: false
    })

    vi.advanceTimersByTime(600_000)

    expect(end.place()).toBe('claude.ai')
    expect(end.deadEnd()).toBe(true)
    expect(end.takesLong()).toBe(false)
    expect(announce).not.toHaveBeenCalled()
  })

  it('says nothing aloud when opening takes long, since the line on the page changes', () => {
    show({step: 'loading'})

    vi.advanceTimersByTime(3000)

    expect(announce).not.toHaveBeenCalled()
  })
})
