import type {Signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import type {Contribution} from '@alexandria/common/contribution-schema'
import {describe, expect, it} from 'vitest'
import {buildContribution} from '../../../shared/testing/build-contribution'
import {buildIdea} from '../../../shared/testing/build-idea'
import {IdeaGraduationComponent} from './idea-graduation.component'

interface IdeaGraduation {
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
