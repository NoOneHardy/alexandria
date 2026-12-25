import type {Signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import type {Contribution} from '@alexandria/common/contribution-schema'
import {describe, expect, it} from 'vitest'
import {buildContribution} from '../../../shared/testing/build-contribution'
import {buildIdea} from '../../../shared/testing/build-idea'
import {IdeaGraduationComponent} from './idea-graduation.component'

interface IdeaGraduation {
  shownPath: Signal<string>
  graduation: Signal<Contribution | undefined>
}

function showGraduation(
  graduationLink: string,
  contributions: Contribution[] = []
): IdeaGraduation {
  const fixture = TestBed.createComponent(IdeaGraduationComponent)
  fixture.componentRef.setInput(
    'idea',
    buildIdea({id: 'kettle', stage: 'graduated', graduationLink, contributions})
  )
  fixture.componentRef.setInput('graduationLink', graduationLink)
  return fixture.componentInstance as unknown as IdeaGraduation
}

describe('IdeaGraduationComponent', () => {
  it.each([
    ['https://example.com/', ''],
    ['https://example.com/kettle?tab=1#top', '/kettle?tab=1#top'],
    [`https://example.com/${'k'.repeat(1900)}`, `/${'k'.repeat(37)} …`]
  ])('shows what follows the host of %s, shortened', (link, shownPath) => {
    expect(showGraduation(link).shownPath()).toBe(shownPath)
  })

  it('finds the change that Graduated the Idea', () => {
    const graduated = buildContribution({kind: 'graduated', body: 'link'})

    expect(
      showGraduation('https://example.com/', [
        buildContribution({kind: 'captured', body: 'Kettle'}),
        graduated,
        buildContribution({kind: 'note', body: 'Done'})
      ]).graduation()
    ).toEqual(graduated)
  })
})
