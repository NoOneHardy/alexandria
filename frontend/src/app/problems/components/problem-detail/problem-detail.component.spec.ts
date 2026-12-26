import {signal, type WritableSignal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {form, type SchemaPath} from '@angular/forms/signals'
import {provideRouter} from '@angular/router'
import {beforeEach, describe, expect, it, vi} from 'vitest'
import {FormsService} from '../../../shared/services/forms.service'
import {buildProblem} from '../../../shared/testing/build-problem'
import {MORE_BUTTON_ID} from './more-button-id'
import {ProblemDetailComponent} from './problem-detail.component'

const TEA = buildProblem({id: 'tea', title: 'Cold tea'})
const LAMP = buildProblem({id: 'lamp', title: 'Bright lamp'})

interface ProblemDetail {
  validateTitle: (title: SchemaPath<string>) => void
  findTitleHolder: (title: string | null) => string | null
}

describe('ProblemDetailComponent', () => {
  let fixture: ComponentFixture<ProblemDetailComponent>
  let detail: ProblemDetail

  const listTitleErrors = (
    title: WritableSignal<string>
  ): (string | undefined)[] =>
    TestBed.runInInjectionContext(() =>
      form(title, (path) => {
        detail.validateTitle(path)
      })()
        .errors()
        .map(({message}) => message)
    )

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [FormsService, provideRouter([])]
    })
    fixture = TestBed.createComponent(ProblemDetailComponent)
    detail = fixture.componentInstance as unknown as ProblemDetail
    fixture.componentRef.setInput('street', {
      problem: TEA,
      ideas: [],
      mergedOriginals: []
    })
    fixture.componentRef.setInput('otherProblems', [LAMP])
    fixture.componentRef.setInput('takenTitle', null)
  })

  it('refuses the Title of another Problem, in any case, and leads to that one', () => {
    expect(listTitleErrors(signal(' BRIGHT LAMP '))).toEqual([
      'Another Problem already has this Title.'
    ])
    expect(detail.findTitleHolder(' BRIGHT LAMP ')).toBe(LAMP.id)
  })

  it('refuses the Title that the backend refused, and leads to the Problem that has it', () => {
    fixture.componentRef.setInput('takenTitle', {
      title: 'Squeaky door',
      holderId: 'door'
    })

    expect(listTitleErrors(signal('squeaky door'))).toHaveLength(1)
    expect(detail.findTitleHolder('squeaky door')).toBe('door')
  })

  it('gives the focus of a reopened form back to the button that opens it', () => {
    const forms = TestBed.inject(FormsService)
    const open = vi.spyOn(forms, 'open')
    forms.startOverFor(TEA.id)

    fixture.componentInstance.reopenForm('tea:link')
    fixture.componentInstance.reopenForm('tea:title')
    fixture.componentInstance.reopenForm('lamp:title')

    expect(open.mock.calls).toEqual([
      ['tea:link'],
      ['tea:title', MORE_BUTTON_ID]
    ])
  })

  it('accepts its own Title in another case', () => {
    expect(listTitleErrors(signal('COLD TEA'))).toEqual([])
    expect(detail.findTitleHolder('COLD TEA')).toBeNull()
  })

  it('leads nowhere while no Title is refused', () => {
    expect(detail.findTitleHolder(null)).toBeNull()
  })
})
