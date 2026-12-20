import type {Signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {type FieldTree, submit} from '@angular/forms/signals'
import type {Idea} from '@alexandria/common/idea-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {buildIdeaProblem} from '../../testing/build-idea-problem'
import {IdeaProblemsComponent} from './idea-problems.component'

const LINKED_PROBLEM = buildIdeaProblem({id: 'cold-tea'})
const UNLINKED_PROBLEM = buildIdeaProblem({id: 'loud-kettle'})

interface IdeaProblems {
  unlinkedProblems: Signal<Idea['problems']>
  linkProblemForm: FieldTree<{problemId: string | null}>
}

describe('IdeaProblemsComponent', () => {
  let panel: IdeaProblems
  let linkedProblemIds: string[]
  let saveSucceeds: boolean

  beforeEach(() => {
    linkedProblemIds = []
    saveSucceeds = true
    const fixture = TestBed.createComponent(IdeaProblemsComponent)
    fixture.componentRef.setInput('readOnly', false)
    fixture.componentRef.setInput('problems', [LINKED_PROBLEM])
    fixture.componentRef.setInput('allProblems', [
      LINKED_PROBLEM,
      UNLINKED_PROBLEM
    ])
    fixture.componentRef.setInput('linkProblem', (problemId: string) => {
      linkedProblemIds.push(problemId)
      return Promise.resolve(saveSucceeds)
    })
    panel = fixture.componentInstance as unknown as IdeaProblems
  })

  it('offers only the Problems that are not linked yet', () => {
    expect(panel.unlinkedProblems()).toEqual([UNLINKED_PROBLEM])
  })

  it('links the chosen Problem and empties the form', async () => {
    panel.linkProblemForm.problemId().value.set(UNLINKED_PROBLEM.id)

    await submit(panel.linkProblemForm)

    expect(linkedProblemIds).toEqual([UNLINKED_PROBLEM.id])
    expect(panel.linkProblemForm.problemId().value()).toBeNull()
  })

  it('asks for a Problem when none is chosen and links nothing', async () => {
    await submit(panel.linkProblemForm)

    expect(
      panel.linkProblemForm
        .problemId()
        .errors()
        .map(({message}) => message)
    ).toEqual(['Choose a Problem to link.'])
    expect(linkedProblemIds).toEqual([])
  })

  it('keeps the chosen Problem when it was not linked', async () => {
    saveSucceeds = false
    panel.linkProblemForm.problemId().value.set(UNLINKED_PROBLEM.id)

    await submit(panel.linkProblemForm)

    expect(panel.linkProblemForm.problemId().value()).toBe(UNLINKED_PROBLEM.id)
  })
})
