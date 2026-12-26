import {provideHttpClient} from '@angular/common/http'
import {provideHttpClientTesting} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import type {Idea} from '@alexandria/common/idea-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {FormsService} from '../../../shared/services/forms.service'
import {buildIdea} from '../../../shared/testing/build-idea'
import {buildProblem} from '../../../shared/testing/build-problem'
import {LinkIdeaComponent} from './link-idea.component'

const FORM_KEY = 'tea:link'
const KETTLE = buildIdea({id: 'kettle'})
const TEAPOT = buildIdea({id: 'teapot'})

interface LinkIdea {
  link: (idea: Idea) => Promise<void>
}

describe('LinkIdeaComponent', () => {
  let linkIdea: LinkIdea
  let forms: FormsService
  let sentIds: string[]
  let answer: (linked: boolean) => void

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [FormsService, provideHttpClient(), provideHttpClientTesting()]
    })
    forms = TestBed.inject(FormsService)
    forms.open(FORM_KEY)
    sentIds = []
    const fixture = TestBed.createComponent(LinkIdeaComponent)
    fixture.componentRef.setInput(
      'problem',
      buildProblem({id: 'tea', title: 'Cold tea'})
    )
    fixture.componentRef.setInput('formKey', FORM_KEY)
    fixture.componentRef.setInput('linkIdea', ({id}: Idea) => {
      sentIds.push(id)
      return new Promise<boolean>((resolve) => {
        answer = resolve
      })
    })
    linkIdea = fixture.componentInstance as unknown as LinkIdea
  })

  it('ignores another press while an Idea is being linked, and closes afterwards', async () => {
    const linking = linkIdea.link(KETTLE)
    await linkIdea.link(TEAPOT)
    expect(sentIds).toEqual(['kettle'])

    answer(true)
    await linking

    expect(forms.isOpen(FORM_KEY)).toBe(false)
  })

  it('stays open when the Idea was not linked, and takes the next one', async () => {
    const linking = linkIdea.link(KETTLE)
    answer(false)
    await linking
    expect(forms.isOpen(FORM_KEY)).toBe(true)

    void linkIdea.link(TEAPOT)

    expect(sentIds).toEqual(['kettle', 'teapot'])
  })
})
