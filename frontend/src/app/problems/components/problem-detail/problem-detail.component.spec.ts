import type {Signal, WritableSignal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {type FieldTree, submit} from '@angular/forms/signals'
import {provideRouter} from '@angular/router'
import {beforeEach, describe, expect, it} from 'vitest'
import type {SaveResult} from '../../../shared/models/save-result'
import type {ProblemStreet} from '../../models/problem-street'
import {buildProblem} from '../../testing/build-problem'
import {ProblemDetailComponent} from './problem-detail.component'

const TEA_STREET: ProblemStreet = {
  problem: buildProblem({id: 'tea', title: 'Cold tea'}),
  ideas: [],
  mergedOriginals: []
}
const LAMP_STREET: ProblemStreet = {
  problem: buildProblem({id: 'lamp', title: 'Bright lamp'}),
  ideas: [],
  mergedOriginals: []
}

interface ProblemDetail {
  partInChange: WritableSignal<'title' | 'statement' | null>
  titleForm: FieldTree<{title: string}>
  rewriteAndClose: (statement: string) => Promise<boolean>
  cancelChange: () => void
  problem: Signal<ProblemStreet['problem']>
}

describe('ProblemDetailComponent', () => {
  let fixture: ComponentFixture<ProblemDetailComponent>
  let detail: ProblemDetail
  let renamedTo: string[]

  const show = (street: ProblemStreet): void => {
    fixture.componentRef.setInput('street', street)
    TestBed.tick()
  }

  const answerRenameWith = (result: SaveResult | Promise<SaveResult>): void => {
    fixture.componentRef.setInput('rename', (title: string) => {
      renamedTo.push(title)
      return Promise.resolve(result)
    })
  }

  const answerRewriteWith = (saved: boolean | Promise<boolean>): void => {
    fixture.componentRef.setInput('rewrite', () => Promise.resolve(saved))
  }

  beforeEach(() => {
    TestBed.configureTestingModule({providers: [provideRouter([])]})
    fixture = TestBed.createComponent(ProblemDetailComponent)
    detail = fixture.componentInstance as unknown as ProblemDetail
    renamedTo = []
    fixture.componentRef.setInput('opened', false)
    fixture.componentRef.setInput('notice', null)
    answerRenameWith('saved')
    answerRewriteWith(true)
    show(TEA_STREET)
  })

  it('has no form open until someone asks for one', () => {
    expect(detail.partInChange()).toBeNull()
  })

  it('starts renaming from the saved Title, renames to the trimmed text and closes the form', async () => {
    detail.partInChange.set('title')
    expect(detail.titleForm.title().value()).toBe('Cold tea')

    detail.titleForm.title().value.set('  Lukewarm tea ')
    await submit(detail.titleForm)

    expect(renamedTo).toEqual(['Lukewarm tea'])
    expect(detail.partInChange()).toBeNull()
  })

  it('keeps the form open with the reason when the Title is taken', async () => {
    answerRenameWith('title-taken')
    detail.partInChange.set('title')
    detail.titleForm.title().value.set('Bright lamp')

    await submit(detail.titleForm)

    expect(detail.partInChange()).toBe('title')
    expect(
      detail.titleForm
        .title()
        .errors()
        .map(({message}) => message)
    ).toEqual(['Another Problem already has this Title.'])
  })

  it('keeps the form open with its text when the Title is not saved', async () => {
    answerRenameWith('not-saved')
    detail.partInChange.set('title')
    detail.titleForm.title().value.set('Lukewarm tea')

    await submit(detail.titleForm)

    expect(detail.partInChange()).toBe('title')
    expect(detail.titleForm.title().value()).toBe('Lukewarm tea')
  })

  it('closes the form once the statement is rewritten, and keeps it open when it is not', async () => {
    detail.partInChange.set('statement')
    answerRewriteWith(false)
    TestBed.tick()
    expect(await detail.rewriteAndClose('Tea is cold')).toBe(false)
    expect(detail.partInChange()).toBe('statement')

    answerRewriteWith(true)
    TestBed.tick()
    expect(await detail.rewriteAndClose('Tea is cold')).toBe(true)
    expect(detail.partInChange()).toBeNull()
  })

  it('drops the typed Title when the change is cancelled', () => {
    detail.partInChange.set('title')
    detail.titleForm.title().value.set('Lukewarm tea')

    detail.cancelChange()

    expect(detail.partInChange()).toBeNull()
    expect(detail.titleForm.title().value()).toBe('Cold tea')
  })

  it('closes the form when another Problem is shown', () => {
    detail.partInChange.set('statement')

    show(LAMP_STREET)

    expect(detail.partInChange()).toBeNull()
    expect(detail.titleForm.title().value()).toBe('Bright lamp')
  })

  it('leaves the form of another Problem open when a save answers late', async () => {
    let answer: (saved: boolean) => void = () => undefined
    answerRewriteWith(
      new Promise<boolean>((resolve) => {
        answer = resolve
      })
    )
    TestBed.tick()
    detail.partInChange.set('statement')
    const rewriting = detail.rewriteAndClose('Tea is cold')
    show(LAMP_STREET)
    detail.partInChange.set('title')

    answer(true)
    await rewriting

    expect(detail.partInChange()).toBe('title')
  })
})
