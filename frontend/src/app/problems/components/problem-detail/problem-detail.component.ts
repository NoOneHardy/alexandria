import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild
} from '@angular/core'
import {form, FormRoot} from '@angular/forms/signals'
import {MatButton, MatIconButton} from '@angular/material/button'
import {MatMenu, MatMenuItem, MatMenuTrigger} from '@angular/material/menu'
import {RouterLink} from '@angular/router'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {TitleFieldComponent} from '../../../shared/components/title-field/title-field.component'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import {MenuFocusDirective} from '../../../shared/directives/menu-focus.directive'
import type {SaveResult} from '../../../shared/models/save-result'
import {IdeaBuildingPipe} from '../../../shared/pipes/idea-building.pipe'
import type {ProblemNotice} from '../../models/problem-notice'
import type {ProblemStreet} from '../../models/problem-street'
import {IdeaCountPipe} from '../../pipes/idea-count.pipe'
import {buildProblemTitleTakenError} from '../../validation/build-problem-title-taken-error'
import {validateProblemTitle} from '../../validation/validate-problem-title'
import {ProblemStatementFormComponent} from '../problem-statement-form/problem-statement-form.component'

type ProblemPart = 'title' | 'statement'

/** A Problem with its Ideas as Buildings along a street, the furthest first. */
@Component({
  selector: 'alx-problem-detail',
  imports: [
    BuildingComponent,
    FormRoot,
    IconComponent,
    IdeaBuildingPipe,
    IdeaCountPipe,
    MatButton,
    MatIconButton,
    MatMenu,
    MatMenuItem,
    MatMenuTrigger,
    MenuFocusDirective,
    PageFocusDirective,
    ProblemStatementFormComponent,
    RouterLink,
    TitleFieldComponent
  ],
  templateUrl: './problem-detail.component.html',
  styleUrl: './problem-detail.component.scss',
  host: {role: 'region', '[attr.aria-label]': "'Problem: ' + problem().title"}
})
export class ProblemDetailComponent {
  private readonly injector = inject(Injector)
  readonly street = input.required<ProblemStreet>()
  /** The Problem the address names has the page's heading, one only shown beside the list a lower one. */
  readonly opened = input.required<boolean>()
  readonly notice = input.required<ProblemNotice | null>()
  readonly rename = input.required<(title: string) => Promise<SaveResult>>()
  readonly rewrite = input.required<(statement: string) => Promise<boolean>>()
  /** Hands over what takes the focus once the confirmation closes. */
  readonly deleteRequested = output<HTMLElement>()
  readonly reloadRequested = output()
  readonly backToListRequested = output()
  protected readonly problem = computed(() => this.street().problem)
  private readonly problemId = computed(() => this.problem().id)
  private readonly savedTitle = computed(() => this.problem().title)
  // No form is open until someone asks for it.
  protected readonly partInChange = signal<ProblemPart | null>(null)
  protected readonly stageLabels = STAGE_LABELS
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
  private readonly title = viewChild<ElementRef<HTMLHeadingElement>>('title')
  private readonly moreButton = viewChild<
    unknown,
    ElementRef<HTMLButtonElement>
  >('more', {read: ElementRef})

  protected readonly titleForm = form(
    signal({title: ''}),
    (rename) => {
      validateProblemTitle(rename.title)
    },
    {
      submission: {
        action: async (rename) => {
          const problemId = this.problemId()
          const result = await this.rename()(rename.title().value().trim())
          if (result === 'title-taken') {
            return buildProblemTitleTakenError(rename.title)
          }
          if (result === 'saved') this.closeForm(problemId)
          return undefined
        }
      }
    }
  )

  constructor() {
    effect(() => {
      this.titleForm().reset({title: this.savedTitle()})
    })
    effect(() => {
      this.problemId()
      this.partInChange.set(null)
    })
  }

  focusTitle(): void {
    this.title()?.nativeElement.focus()
  }

  protected readonly rewriteAndClose = async (
    statement: string
  ): Promise<boolean> => {
    const problemId = this.problemId()
    const saved = await this.rewrite()(statement)
    if (saved) this.closeForm(problemId)
    return saved
  }

  protected cancelChange(): void {
    this.titleForm().reset({title: this.savedTitle()})
    this.closeForm(this.problemId())
  }

  protected requestDelete(): void {
    const moreButton = this.moreButton()?.nativeElement
    if (moreButton !== undefined) this.deleteRequested.emit(moreButton)
  }

  // The answer to a save closes only the form of the Problem it was for. The
  // focus goes back to the menu the form was opened from.
  private closeForm(problemId: string): void {
    if (problemId !== this.problemId()) return
    this.partInChange.set(null)
    afterNextRender(() => this.moreButton()?.nativeElement.focus(), {
      injector: this.injector
    })
  }
}
