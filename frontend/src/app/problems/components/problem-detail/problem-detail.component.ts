import {CdkMenu, CdkMenuItem} from '@angular/cdk/menu'
import {
  Component,
  computed,
  type ElementRef,
  inject,
  input,
  output,
  viewChild,
  viewChildren
} from '@angular/core'
import {type SchemaPath, validate} from '@angular/forms/signals'
import {RouterLink} from '@angular/router'
import {isSameTitle} from '@alexandria/common/is-same-title'
import type {Idea} from '@alexandria/common/idea-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import {PROBLEM_STATEMENT_MAX_LENGTH} from '@alexandria/common/problem-statement-max-length'
import {TITLE_MAX_LENGTH} from '@alexandria/common/title-max-length'
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {DraftFormComponent} from '../../../shared/components/draft-form/draft-form.component'
import {SaveRefusalComponent} from '../../../shared/components/save-refusal/save-refusal.component'
import {FormOpenerDirective} from '../../../shared/directives/form-opener.directive'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import {MenuTriggerDirective} from '../../../shared/directives/menu-trigger.directive'
import {CaptureForProblemService} from '../../../shared/services/capture-for-problem.service'
import {FormsService} from '../../../shared/services/forms.service'
import {IdeaBuildingPipe} from '../../../shared/pipes/idea-building.pipe'
import type {TakenTitle} from '../../models/taken-title'
import {StageOrTypePipe} from '../../../shared/pipes/stage-or-type.pipe'
import type {ProblemStreet} from '../../../shared/models/problem-street'
import {IdeaCountPipe} from '../../../shared/pipes/idea-count.pipe'
import {IdeaNeedTextPipe} from '../../../shared/pipes/idea-need-text.pipe'
import {LinkIdeaComponent} from '../link-idea/link-idea.component'
import {MORE_BUTTON_ID} from './more-button-id'
import {PROBLEM_TITLE_TAKEN_MESSAGE} from '../../../shared/validation/problem-title-taken-message'
import {validateProblemStatement} from '../../../shared/validation/validate-problem-statement'
import {validateProblemTitle} from '../../../shared/validation/validate-problem-title'

/** A Problem with its Ideas as Buildings along a street, the furthest first. */
@Component({
  selector: 'alx-problem-detail',
  imports: [
    BuildingComponent,
    CdkMenu,
    CdkMenuItem,
    DraftFormComponent,
    FormOpenerDirective,
    IconComponent,
    IdeaBuildingPipe,
    IdeaCountPipe,
    LinkIdeaComponent,
    IdeaNeedTextPipe,
    MenuTriggerDirective,
    PageFocusDirective,
    RouterLink,
    SaveRefusalComponent,
    StageOrTypePipe
  ],
  templateUrl: './problem-detail.component.html',
  styleUrl: './problem-detail.component.scss',
  host: {role: 'region', '[attr.aria-label]': "'Problem: ' + problem().title"}
})
export class ProblemDetailComponent {
  protected readonly forms = inject(FormsService)
  private readonly captureForProblem = inject(CaptureForProblemService)
  readonly street = input.required<ProblemStreet>()
  /** The Problem the address names has the page's heading, one only shown beside the list a lower one. */
  readonly opened = input.required<boolean>()
  /** What the Title is compared with, as only one Problem can have it. */
  readonly otherProblems = input.required<readonly Problem[]>()
  /** The Title that was refused although none of these has it. */
  readonly takenTitle = input.required<TakenTitle | null>()
  readonly rename = input.required<(title: string) => Promise<boolean>>()
  readonly linkIdea = input.required<(idea: Idea) => Promise<boolean>>()
  /** The Idea whose Building is laid down on the street. */
  readonly justLinkedId = input.required<string | null>()
  readonly rewrite = input.required<(statement: string) => Promise<boolean>>()
  /** Hands over what takes the focus once the dialog closes. */
  readonly deleteRequested = output<HTMLElement>()
  readonly backToListRequested = output()
  protected readonly problem = computed(() => this.street().problem)
  protected readonly titleKey = computed(() => this.forms.buildKey('title'))
  protected readonly statementKey = computed(() =>
    this.forms.buildKey('statement')
  )
  protected readonly linkKey = computed(() => this.forms.buildKey('link'))
  protected readonly titleLimit = TITLE_MAX_LENGTH
  protected readonly statementLimit = PROBLEM_STATEMENT_MAX_LENGTH
  protected readonly moreButtonId = MORE_BUTTON_ID
  private readonly title = viewChild<ElementRef<HTMLHeadingElement>>('title')
  private readonly moreButton = viewChild<ElementRef<HTMLButtonElement>>('more')

  protected readonly validateTitle = (title: SchemaPath<string>): void => {
    validateProblemTitle(title)
    validate(title, ({value}) =>
      this.findTitleHolder(value()) === null
        ? undefined
        : {kind: 'taken', message: PROBLEM_TITLE_TAKEN_MESSAGE}
    )
  }
  protected readonly validateStatement = validateProblemStatement
  private readonly draftForms = viewChildren(DraftFormComponent)

  focusTitle(): void {
    this.title()?.nativeElement.focus()
  }

  /** For when the button that had the focus is gone. */
  focusFormOrTitle(formKey: string | null): void {
    const openForm = this.draftForms().find(
      (draftForm) => draftForm.formKey() === formKey
    )
    if (openForm === undefined) this.focusTitle()
    else openForm.focusField()
  }

  protected findTitleHolder(title: string | null): string | null {
    if (title === null) return null
    const taken = this.takenTitle()
    if (taken !== null && isSameTitle(taken.title, title)) return taken.holderId
    const holder = this.otherProblems().find((other) =>
      isSameTitle(other.title, title)
    )
    return holder?.id ?? null
  }

  /** For a form whose save the end of the session interrupted. */
  reopenForm(formKey: string): void {
    if (!this.forms.ownsForm(formKey)) return
    if (formKey === this.linkKey()) this.forms.open(formKey)
    else this.openForm(formKey)
  }

  // An entry leaves with its menu, so the button of the menu gets the focus
  // back.
  protected openForm(formKey: string): void {
    this.forms.open(formKey, MORE_BUTTON_ID)
  }

  protected captureFor(problem: Problem): void {
    void this.captureForProblem.open(problem)
  }

  protected requestDelete(): void {
    const moreButton = this.moreButton()?.nativeElement
    if (moreButton !== undefined) this.deleteRequested.emit(moreButton)
  }
}
