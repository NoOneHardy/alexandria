import {Clipboard} from '@angular/cdk/clipboard'
import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import type {AgentHandOffBrief} from '@alexandria/common/agent-hand-off-brief-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {IdeaHandOffBriefComponent} from './idea-hand-off-brief.component'

const GENERATED_KETTLE_BRIEF = '# Kettle\n\n## Core Statement\n\nA kettle'
const AGENT_KETTLE_BRIEF: AgentHandOffBrief = {
  text: '# Kettle\n\nBuild the temperature control first.',
  agentName: 'Claude'
}

interface IdeaHandOffBrief {
  copyBrief(brief: 'agent' | 'generated'): void
  copyOutcome: Signal<{briefName: string; copied: boolean} | null>
}

describe('IdeaHandOffBriefComponent', () => {
  let fixture: ComponentFixture<IdeaHandOffBriefComponent>
  let panel: IdeaHandOffBrief
  let copiedTexts: string[]
  let copySucceeds: boolean

  beforeEach(() => {
    copiedTexts = []
    copySucceeds = true
    TestBed.configureTestingModule({
      providers: [
        {
          provide: Clipboard,
          useValue: {
            copy: (text: string) => {
              copiedTexts.push(text)
              return copySucceeds
            }
          }
        }
      ]
    })
    fixture = TestBed.createComponent(IdeaHandOffBriefComponent)
    panel = fixture.componentInstance as unknown as IdeaHandOffBrief
    showBriefs(null)
  })

  function showBriefs(
    agentHandOffBrief: AgentHandOffBrief | null,
    handOffBrief = GENERATED_KETTLE_BRIEF
  ): void {
    fixture.componentRef.setInput('graduated', true)
    fixture.componentRef.setInput('handOffBrief', handOffBrief)
    fixture.componentRef.setInput('agentHandOffBrief', agentHandOffBrief)
    TestBed.tick()
  }

  it('copies the generated Hand-off Brief and calls it the Hand-off Brief when no Agent attached one', () => {
    panel.copyBrief('generated')

    expect(copiedTexts).toEqual([GENERATED_KETTLE_BRIEF])
    expect(panel.copyOutcome()).toEqual({
      briefName: 'Hand-off Brief',
      copied: true
    })
  })

  it("copies the Agent's Hand-off Brief and names its Agent", () => {
    showBriefs(AGENT_KETTLE_BRIEF)

    panel.copyBrief('agent')

    expect(copiedTexts).toEqual([AGENT_KETTLE_BRIEF.text])
    expect(panel.copyOutcome()).toEqual({
      briefName: 'Hand-off Brief by Claude',
      copied: true
    })
  })

  it("calls the generated one the generated Hand-off Brief beside an Agent's", () => {
    showBriefs(AGENT_KETTLE_BRIEF)

    panel.copyBrief('generated')

    expect(copiedTexts).toEqual([GENERATED_KETTLE_BRIEF])
    expect(panel.copyOutcome()?.briefName).toBe('generated Hand-off Brief')
  })

  it('reports a copy the clipboard refused', () => {
    copySucceeds = false

    panel.copyBrief('generated')

    expect(panel.copyOutcome()?.copied).toBe(false)
  })

  it('forgets the copy once another Hand-off Brief is shown', () => {
    panel.copyBrief('generated')

    showBriefs(AGENT_KETTLE_BRIEF)

    expect(panel.copyOutcome()).toBeNull()
  })
})
