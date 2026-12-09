import type {CaptureIdea} from '@alexandria/common/capture-idea-schema'
import type {IdeaType} from '@alexandria/common/idea-type-schema'
import {afterEach, beforeEach, describe, expect, it} from 'vitest'
import {createAccounts} from '../accounts/index.ts'
import type {Database} from '../db/models/database.ts'
import {openDatabase} from '../db/open-database.ts'
import {createProblems} from '../problems/index.ts'
import type {Actor} from '../shared/models/actor.ts'
import {createIdeas} from './create-ideas.ts'
import type {Ideas} from './models/ideas.ts'

let db: Database
let ideas: Ideas
let person: Actor

beforeEach(() => {
  db = openDatabase(':memory:')
  ideas = createIdeas(db, createProblems(db))
  const account = createAccounts(db).recordLogin({
    provider: 'github',
    subject: '1',
    login: 'ada',
    name: 'Ada Lovelace',
    avatarUrl: null
  })
  person = {
    accountId: account.id,
    displayName: account.displayName,
    agent: null
  }
})

afterEach(() => {
  db.$client.close()
})

function buildCapture(overrides: Partial<CaptureIdea> = {}): CaptureIdea {
  return {
    coreStatement: 'A kettle that remembers how each person takes tea',
    ideaType: 'software',
    problemIds: [],
    questions: [],
    assumptions: [],
    ...overrides
  }
}

describe('capturing an Idea', () => {
  it.each<IdeaType>([
    'software',
    'physical-product',
    'business',
    'creative-work'
  ])('starts a %s Idea as a Spark at version 1', (ideaType) => {
    const idea = ideas.capture(person, buildCapture({ideaType}))

    expect(idea).toMatchObject({ideaType, stage: 'spark', version: 1})
  })

  it('keeps an Other Idea outside the Lifecycle, with no stage', () => {
    const idea = ideas.capture(person, buildCapture({ideaType: 'other'}))

    expect(idea).toMatchObject({ideaType: 'other', stage: null, version: 1})
  })

  it('gives every Idea its own id', () => {
    const first = ideas.capture(person, buildCapture())
    const second = ideas.capture(person, buildCapture())

    expect(first.id).not.toBe(second.id)
  })

  it('records the Core Statement as the captured Contribution, attributed to the Account', () => {
    const idea = ideas.capture(person, buildCapture())

    expect(idea.contributions).toEqual([
      {
        kind: 'captured',
        body: 'A kettle that remembers how each person takes tea',
        questionId: null,
        accountId: person.accountId,
        agentClientId: null
      }
    ])
  })

  it('records each Question and then each Assumption after the captured Contribution', () => {
    const idea = ideas.capture(
      person,
      buildCapture({
        questions: ['Who shares a kettle?', 'How hot is too hot?'],
        assumptions: ['People tell the kettle how they take tea']
      })
    )

    expect(idea.contributions.map(({kind, body}) => ({kind, body}))).toEqual([
      {
        kind: 'captured',
        body: 'A kettle that remembers how each person takes tea'
      },
      {kind: 'question-added', body: 'Who shares a kettle?'},
      {kind: 'question-added', body: 'How hot is too hot?'},
      {kind: 'assumption', body: 'People tell the kettle how they take tea'}
    ])
  })

  it('attributes every Contribution of an Agent capture to the Agent acting for the Account', () => {
    const agentActor: Actor = {
      ...person,
      agent: {clientId: 'agent-client', name: 'Claude'}
    }

    const idea = ideas.capture(
      agentActor,
      buildCapture({questions: ['Who shares a kettle?']})
    )

    expect(idea.contributions).toMatchObject([
      {accountId: person.accountId, agentClientId: 'agent-client'},
      {accountId: person.accountId, agentClientId: 'agent-client'}
    ])
  })

  it('stores nothing when its Contributions cannot be recorded', () => {
    const unknownAccount: Actor = {...person, accountId: 'no-such-account'}

    expect(() => ideas.capture(unknownAccount, buildCapture())).toThrow()
    expect(ideas.list()).toEqual([])
  })
})

describe('listing Ideas', () => {
  it('lists nothing before any Idea is captured', () => {
    expect(ideas.list()).toEqual([])
  })

  it('lists each captured Idea as it was captured, with only its own Contributions', () => {
    const kettle = ideas.capture(
      person,
      buildCapture({questions: ['Who shares a kettle?']})
    )
    const rain = ideas.capture(
      person,
      buildCapture({
        coreStatement: 'A stray thought about rain',
        ideaType: 'other'
      })
    )

    expect(ideas.list()).toEqual(expect.arrayContaining([kettle, rain]))
    expect(ideas.list()).toHaveLength(2)
  })
})
