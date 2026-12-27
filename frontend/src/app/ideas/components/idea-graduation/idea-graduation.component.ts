import {
  Component,
  computed,
  type ElementRef,
  input,
  output,
  viewChild
} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {IdeaBuildingPipe} from '../../../shared/pipes/idea-building.pipe'
import {DayLabelPipe} from '../../../shared/pipes/day-label.pipe'
import {LinkHostPipe} from '../../pipes/link-host.pipe'
import {findGraduation} from '../../services/find-graduation'
import {GraduationLinkComponent} from '../graduation-link/graduation-link.component'
import {IdeaHandOffBriefComponent} from '../idea-hand-off-brief/idea-hand-off-brief.component'

/** What went along when an Idea Graduated: its link and its Hand-off Brief. */
@Component({
  selector: 'alx-idea-graduation',
  imports: [
    BuildingComponent,
    DayLabelPipe,
    GraduationLinkComponent,
    IdeaBuildingPipe,
    IdeaHandOffBriefComponent,
    LinkHostPipe
  ],
  templateUrl: './idea-graduation.component.html',
  styleUrl: './idea-graduation.component.scss'
})
export class IdeaGraduationComponent {
  readonly idea = input.required<Idea>()
  readonly graduationLink = input.required<string>()
  /** Whether the Idea just Graduated, so that its Building grows. */
  readonly grown = input.required<boolean>()
  /** Whether nothing else on the page waits for a decision. */
  readonly leads = input.required<boolean>()
  /** The History is wanted; the button that asked gets the focus back. */
  readonly historyRequested = output<HTMLElement>()
  private readonly currentStage =
    viewChild.required<ElementRef<HTMLParagraphElement>>('currentStage')
  protected readonly graduation = computed(() => findGraduation(this.idea()))

  // The button that Graduated the Idea left with its old stage, so the focus
  // moves to the new one, which a screen reader then reads out.
  focusCurrentStage(): void {
    this.currentStage().nativeElement.focus()
  }
}
