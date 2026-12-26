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
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {IdeaBuildingPipe} from '../../../shared/pipes/idea-building.pipe'
import {DayLabelPipe} from '../../../shared/pipes/day-label.pipe'
import {LinkHostPipe} from '../../pipes/link-host.pipe'
import {findGraduation} from '../../services/find-graduation'
import {IdeaHandOffBriefComponent} from '../idea-hand-off-brief/idea-hand-off-brief.component'

const SHOWN_PATH_MAX_LENGTH = 38
const SHORTENED_PATH_LENGTH = 30
const PATH_END_LENGTH = 4

/** What went along when an Idea Graduated: its link and its Hand-off Brief. */
@Component({
  selector: 'alx-idea-graduation',
  imports: [
    BuildingComponent,
    DayLabelPipe,
    IconComponent,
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
  protected readonly endLength = PATH_END_LENGTH
  protected readonly graduation = computed(() => findGraduation(this.idea()))
  // The host stands before it and is never shortened: it says where the link
  // leads.
  protected readonly shownPath = computed(() => {
    const {pathname, search, hash} = new URL(this.graduationLink())
    const path = `${pathname}${search}${hash}`
    if (path === '/') return ''
    return path.length > SHOWN_PATH_MAX_LENGTH
      ? `${path.slice(0, SHORTENED_PATH_LENGTH)} …`
      : path
  })

  // The button that Graduated the Idea left with its old stage, so the focus
  // moves to the new one, which a screen reader then reads out.
  focusCurrentStage(): void {
    this.currentStage().nativeElement.focus()
  }
}
