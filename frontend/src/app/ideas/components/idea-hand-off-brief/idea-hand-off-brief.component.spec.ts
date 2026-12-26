import type {Signal, WritableSignal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import type {Idea} from '@alexandria/common/idea-schema'
import {writeHandOffBrief} from '@alexandria/common/write-hand-off-brief'
import {beforeEach, describe, expect, it} from 'vitest'
import {buildContribution} from '../../../shared/testing/build-contribution'
import {buildIdea} from '../../../shared/testing/build-idea'
import type {MarkdownBlock} from '../../models/markdown-block'
import {IdeaHandOffBriefComponent} from './idea-hand-off-brief.component'

const GRADUATED_KETTLE = buildIdea({
  id: 'kettle',
  title: 'Tea-minded kettle',
  stage: 'graduated',
  graduationLink: 'https://github.com/example/kettle'
})
const KETTLE: Idea = {
  ...GRADUATED_KETTLE,
  handOffBrief: writeHandOffBrief(GRADUATED_KETTLE)
}
const AGENT_BRIEF = {
  text: '# Building the kettle\n\nStart with a hot plate.',
  agentName: 'Claude'
}
const LONG_AGENT_BRIEF = {
  ...AGENT_BRIEF,
  text: `${'boil '.repeat(100)}\n\n`.repeat(10) + 'boil '.repeat(10)
}

interface IdeaHandOffBrief {
  version: WritableSignal<'agent' | 'generated'>
  markdown: Signal<string>
  shownBlocks: Signal<MarkdownBlock[]>
  headingShift: Signal<number>
  isLong: Signal<boolean>
  shownWhole: Signal<boolean>
  wordCount: Signal<number>
  showsMarkdown: Signal<boolean>
  copyBlocked: Signal<boolean>
  changesSinceGraduation: Signal<string | null>
  showWhole(): void
  switchFormat(): void
  showCopyOutcome(outcome: 'copied' | 'failed'): void
}

describe('IdeaHandOffBriefComponent', () => {
  let fixture: ComponentFixture<IdeaHandOffBriefComponent>
  let brief: IdeaHandOffBrief

  beforeEach(() => {
    fixture = TestBed.createComponent(IdeaHandOffBriefComponent)
    brief = fixture.componentInstance as unknown as IdeaHandOffBrief
    fixture.componentRef.setInput('topHeadingLevel', 4)
    fixture.componentRef.setInput('leads', true)
    show(KETTLE)
  })

  function show(idea: Idea): void {
    fixture.componentRef.setInput('idea', idea)
  }

  it("shows an Agent's version first, with the generated one a switch away", () => {
    show({...KETTLE, agentHandOffBrief: AGENT_BRIEF})

    expect(brief.markdown()).toBe(AGENT_BRIEF.text)
    brief.version.set('generated')
    expect(brief.markdown()).toBe(KETTLE.handOffBrief)
  })

  it('keeps the version chosen while other parts of the Idea change', () => {
    show({...KETTLE, agentHandOffBrief: AGENT_BRIEF})
    brief.version.set('generated')

    show({...KETTLE, agentHandOffBrief: {...AGENT_BRIEF}, version: 2})

    expect(brief.version()).toBe('generated')
  })

  it('leaves out the Title that the page already shows, and only that one', () => {
    expect(brief.shownBlocks()[0]).toMatchObject({
      kind: 'heading',
      content: [{text: 'Core Statement'}]
    })
    expect(brief.headingShift()).toBe(2)

    show({...KETTLE, agentHandOffBrief: AGENT_BRIEF})

    expect(brief.shownBlocks()[0]).toMatchObject({
      kind: 'heading',
      content: [{text: 'Building the kettle'}]
    })
    expect(brief.headingShift()).toBe(3)
  })

  it('shortens a long version until all of it is asked for, and again after a switch', () => {
    show({...KETTLE, agentHandOffBrief: LONG_AGENT_BRIEF})
    expect(brief.isLong()).toBe(true)
    expect(brief.wordCount()).toBe(1000)
    const shortened = JSON.stringify(brief.shownBlocks())
    expect(shortened.length).toBeLessThan(800)

    brief.showWhole()
    expect(JSON.stringify(brief.shownBlocks()).length).toBeGreaterThan(5000)

    brief.version.set('generated')
    brief.version.set('agent')
    expect(brief.shownWhole()).toBe(false)
  })

  it('shows the Markdown to copy by hand when copying is blocked', () => {
    brief.showCopyOutcome('failed')

    expect(brief.showsMarkdown()).toBe(true)
    expect(brief.copyBlocked()).toBe(true)

    brief.switchFormat()
    expect(brief.showsMarkdown()).toBe(false)
    expect(brief.copyBlocked()).toBe(false)
  })

  it('no longer says that copying is blocked once the other version is shown', () => {
    show({...KETTLE, agentHandOffBrief: AGENT_BRIEF})
    brief.showCopyOutcome('failed')

    brief.version.set('generated')

    expect(brief.copyBlocked()).toBe(false)
  })

  it('stays formatted when the copy worked', () => {
    brief.showCopyOutcome('copied')

    expect(brief.showsMarkdown()).toBe(false)
    expect(brief.copyBlocked()).toBe(false)
  })

  it('names what changed since Graduation beside the generated version only', () => {
    const changed = {...KETTLE, title: 'Kettle', firstStep: 'Boil water'}
    show(changed)
    expect(brief.changesSinceGraduation()).toBe('Title and First Step')

    show({...changed, agentHandOffBrief: AGENT_BRIEF})
    expect(brief.changesSinceGraduation()).toBeNull()

    show(KETTLE)
    expect(brief.changesSinceGraduation()).toBeNull()
  })

  it('knows the day of the Graduation, if it has one', () => {
    const graduatedAt = '2026-10-07T12:00:00.000Z'
    const showGraduatedAt = (createdAt: string | null): string | null => {
      show({
        ...KETTLE,
        contributions: [
          buildContribution({kind: 'graduated', body: 'link', createdAt})
        ]
      })
      return (
        fixture.componentInstance as unknown as {
          graduatedAt: Signal<string | null>
        }
      ).graduatedAt()
    }

    expect(showGraduatedAt(graduatedAt)).toBe(graduatedAt)
    expect(showGraduatedAt(null)).toBeNull()
  })
})
