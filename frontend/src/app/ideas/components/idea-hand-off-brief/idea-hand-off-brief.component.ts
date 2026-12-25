import {NgTemplateOutlet} from '@angular/common'
import {Component, computed, inject, input, linkedSignal} from '@angular/core'
import {MatButton} from '@angular/material/button'
import {MatTab, MatTabGroup} from '@angular/material/tabs'
import type {AgentHandOffBrief} from '@alexandria/common/agent-hand-off-brief-schema'
import {CopyService} from '../../../shared/services/copy.service'

type BriefChoice = 'agent' | 'generated'

@Component({
  selector: 'alx-idea-hand-off-brief',
  imports: [MatButton, MatTab, MatTabGroup, NgTemplateOutlet],
  templateUrl: './idea-hand-off-brief.component.html',
  styleUrl: './idea-hand-off-brief.component.scss'
})
export class IdeaHandOffBriefComponent {
  readonly graduated = input.required<boolean>()
  readonly handOffBrief = input.required<string>()
  readonly agentHandOffBrief = input.required<AgentHandOffBrief | null>()

  private readonly copyAttempt = linkedSignal<
    {generated: string; agent: AgentHandOffBrief | null},
    {brief: BriefChoice; copied: boolean} | null
  >({
    source: () => ({
      generated: this.handOffBrief(),
      agent: this.agentHandOffBrief()
    }),
    computation: () => null
  })
  private readonly copyService = inject(CopyService)

  protected readonly copyOutcome = computed(() => {
    const attempt = this.copyAttempt()
    if (attempt === null) return null
    return {briefName: this.nameBrief(attempt.brief), copied: attempt.copied}
  })

  protected copyBrief(brief: BriefChoice): void {
    const text =
      brief === 'agent' ? this.agentHandOffBrief()?.text : this.handOffBrief()
    this.copyAttempt.set({
      brief,
      copied: text !== undefined && this.copyService.copy(text) === 'copied'
    })
  }

  private nameBrief(brief: BriefChoice): string {
    const agentBrief = this.agentHandOffBrief()
    if (agentBrief === null) return 'Hand-off Brief'
    return brief === 'agent'
      ? `Hand-off Brief by ${agentBrief.agentName}`
      : 'generated Hand-off Brief'
  }
}
