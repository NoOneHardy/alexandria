import {DIALOG_DATA, DialogRef} from '@angular/cdk/dialog'
import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import {type Signal, signal, type WritableSignal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import type {Contribution} from '@alexandria/common/contribution-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import type {ContributorChoice} from '../../models/contributor-choice'
import {SessionService} from '../../../shared/services/session.service'
import {buildContribution} from '../../../shared/testing/build-contribution'
import {flushResponse} from '../../../shared/testing/flush-response'
import {HistoryPanelComponent} from './history-panel.component'

interface HistoryPanel {
  days: Signal<
    {label: string; entries: {change: Contribution; number: number}[]}[]
  >
  contributorChoices: Signal<{value: ContributorChoice}[]>
  nextCount: Signal<number>
  contributor: WritableSignal<ContributorChoice>
  showOlder: () => void
}

const AGENT = {agentClientId: 'agent-1', agentName: 'Claude'}
const OTHER_ACCOUNT = {accountId: 'other', accountName: 'Grace Hopper'}

function buildChange(
  body: string,
  change: Partial<Contribution> = {}
): Contribution {
  return buildContribution({kind: 'question-added', body, ...change})
}

function buildChanges(
  count: number,
  change: Partial<Contribution> = {}
): Contribution[] {
  return Array.from({length: count}, (_, index) =>
    buildChange(`Question ${String(index + 1)}`, change)
  )
}

describe('HistoryPanelComponent', () => {
  let contributions: WritableSignal<Contribution[]>
  let panel: HistoryPanel

  beforeEach(async () => {
    contributions = signal([])
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {provide: DIALOG_DATA, useValue: contributions},
        {provide: DialogRef, useValue: null}
      ]
    })
    const loaded = TestBed.inject(SessionService).load()
    flushResponse(TestBed.inject(HttpTestingController).expectOne('/api/me'), {
      id: buildChange('').accountId,
      displayName: 'Ada Lovelace',
      avatarUrl: null
    })
    await loaded
    panel = TestBed.createComponent(HistoryPanelComponent)
      .componentInstance as unknown as HistoryPanel
  })

  function listShown(): string[] {
    return panel
      .days()
      .flatMap(({entries}) => entries.map(({change}) => change.body))
  }

  function choose(contributor: ContributorChoice): void {
    panel.contributor.set(contributor)
  }

  it('lists the changes newest first and leaves out the Notes', () => {
    contributions.set([
      buildChange('first'),
      buildContribution({kind: 'note', body: 'a Note'}),
      buildChange('second')
    ])

    expect(listShown()).toEqual(['second', 'first'])
  })

  it('puts the changes of one day under that day', () => {
    contributions.set([
      buildChange('first', {createdAt: '2025-03-01T12:00:00.000Z'}),
      buildChange('second', {createdAt: '2025-03-04T11:00:00.000Z'}),
      buildChange('third', {createdAt: '2025-03-04T12:00:00.000Z'})
    ])

    expect(
      panel
        .days()
        .map(({label, entries}) => [
          label,
          entries.map(({change}) => change.body)
        ])
    ).toEqual([
      ['4 Mar 2025', ['third', 'second']],
      ['1 Mar 2025', ['first']]
    ])
  })

  it('says of changes without a date that they have none, and keeps them in their place', () => {
    contributions.set([
      buildChange('first', {createdAt: null}),
      buildChange('second', {createdAt: null}),
      buildChange('third', {createdAt: '2025-03-04T12:00:00.000Z'})
    ])

    expect(panel.days().map(({label}) => label)).toEqual([
      '4 Mar 2025',
      'Without a date'
    ])
    expect(listShown()).toEqual(['third', 'second', 'first'])
  })

  it('shows 25 changes at a time, down to the first', () => {
    contributions.set(buildChanges(60))

    expect(listShown()).toHaveLength(25)
    expect(listShown()[0]).toBe('Question 60')
    expect(panel.nextCount()).toBe(25)

    panel.showOlder()
    expect(listShown()).toHaveLength(50)
    expect(panel.nextCount()).toBe(10)

    panel.showOlder()
    expect(listShown()).toHaveLength(60)
    expect(listShown().at(-1)).toBe('Question 1')
    expect(panel.nextCount()).toBe(0)
  })

  it('shows the changes by everyone, by the reader or by Agents', () => {
    contributions.set([
      buildChange('by the reader'),
      buildChange('by another Account', OTHER_ACCOUNT),
      buildChange('by an Agent', AGENT)
    ])

    expect(listShown()).toEqual([
      'by an Agent',
      'by another Account',
      'by the reader'
    ])
    choose('you')
    expect(listShown()).toEqual(['by the reader'])
    choose('agents')
    expect(listShown()).toEqual(['by an Agent'])
  })

  it('starts with the newest 25 again when others are chosen', () => {
    contributions.set([...buildChanges(60), ...buildChanges(60, AGENT)])
    panel.showOlder()

    choose('agents')

    expect(listShown()).toHaveLength(25)
  })

  it('offers a choice only where people and Agents changed something, and "You" only to who did', () => {
    const listChoices = () => panel.contributorChoices().map(({value}) => value)
    contributions.set([
      buildChange('by the reader'),
      buildContribution({kind: 'note', body: 'by an Agent', ...AGENT})
    ])
    expect(listChoices()).toEqual([])

    contributions.set([buildChange('by an Agent', AGENT)])
    expect(listChoices()).toEqual([])

    contributions.set([
      buildChange('by another Account', OTHER_ACCOUNT),
      buildChange('by an Agent', AGENT)
    ])
    expect(listChoices()).toEqual(['everyone', 'agents'])

    contributions.set([
      buildChange('by the reader'),
      buildChange('by an Agent', AGENT)
    ])
    expect(listChoices()).toEqual(['everyone', 'you', 'agents'])
  })

  it('keeps the number of a change, which holds it open, when newer ones are added or others are chosen', () => {
    const findNumber = () =>
      panel
        .days()
        .flatMap(({entries}) => entries)
        .find(({change}) => change.body === 'by an Agent')?.number
    contributions.set([
      buildChange('by a person'),
      buildChange('by an Agent', AGENT)
    ])
    expect(findNumber()).toBe(2)

    contributions.set([
      buildChange('by a person'),
      buildChange('by an Agent', AGENT),
      buildChange('added later')
    ])
    expect(findNumber()).toBe(2)

    choose('agents')
    expect(findNumber()).toBe(2)
  })
})
