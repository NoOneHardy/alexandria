import {
  afterNextRender,
  Component,
  computed,
  effect,
  inject,
  Injector,
  input,
  output,
  signal,
  untracked,
  viewChild
} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'
import type {LifecycleStage} from '@alexandria/common/lifecycle-stage-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import type {Scale} from '@alexandria/common/scale-schema'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {ProblemsService} from '../../../shared/services/problems.service'
import {watchAddedProblems} from '../../../shared/services/watch-added-problems'
import {FormOpenerDirective} from '../../../shared/directives/form-opener.directive'
import {IdeaActionsService} from '../../services/idea-actions.service'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {nameMissingRequirement} from '../../services/name-missing-requirement'
import {IdeaFirstStepComponent} from '../idea-first-step/idea-first-step.component'
import {IdeaProblemsComponent} from '../idea-problems/idea-problems.component'
import {IdeaScaleComponent} from '../idea-scale/idea-scale.component'

/**
 * What the next stage of an Idea still lacks while nothing else needs the
 * person, with the form for each. An open Blocking Question isn't among it: it
 * is a decision of its own.
 */
@Component({
  selector: 'alx-needs-you-missing',
  imports: [
    FormOpenerDirective,
    IconComponent,
    IdeaFirstStepComponent,
    IdeaProblemsComponent,
    IdeaScaleComponent
  ],
  templateUrl: './needs-you-missing.component.html',
  styleUrl: './needs-you-missing.component.scss'
})
export class NeedsYouMissingComponent {
  private readonly problems = inject(ProblemsService)
  private readonly actions = inject(IdeaActionsService)
  private readonly injector = inject(Injector)
  protected readonly forms = inject(IdeaFormsService)
  readonly idea = input.required<Idea>()
  readonly nextStage = input.required<LifecycleStage>()
  /** Something was filled in, so what was pressed for it may be gone. */
  readonly filledIn = output()
  protected readonly stageLabels = STAGE_LABELS
  private readonly scalePanel = viewChild(IdeaScaleComponent)
  private readonly problemsKey = computed(() =>
    this.forms.buildRowKey('problems')
  )
  private readonly scaleKey = computed(() => this.forms.buildRowKey('scale'))
  private readonly firstStepKey = computed(() =>
    this.forms.buildRowKey('first-step')
  )
  protected readonly missing = computed(() =>
    this.idea().missingRequirements.flatMap((requirement) => {
      const formKey = {
        problem: this.problemsKey(),
        scale: this.scaleKey(),
        'answered-blocking-questions': null,
        'first-step': this.firstStepKey()
      }[requirement]
      return formKey === null
        ? []
        : [
            {
              requirement,
              formKey,
              label: nameMissingRequirement(requirement, this.idea())
            }
          ]
    })
  )
  protected readonly linkableProblems = signal<Problem[] | null>(null)
  protected readonly problemsLoadFailed = signal(false)
  private latestProblemsLoad = 0

  constructor() {
    effect(() => {
      if (this.forms.isOpen(this.problemsKey())) {
        void untracked(() => this.loadProblems())
      }
    })
    // One added over the page meanwhile can be linked as well.
    watchAddedProblems(() => {
      if (this.forms.isOpen(this.problemsKey())) void this.loadProblems()
    })
    effect(() => {
      if (!this.forms.isOpen(this.scaleKey())) return
      afterNextRender(() => this.scalePanel()?.focusFirstChoice(), {
        injector: this.injector
      })
    })
  }

  protected async loadProblems(): Promise<void> {
    const load = ++this.latestProblemsLoad
    this.problemsLoadFailed.set(false)
    try {
      const problems = await this.problems.list()
      if (load === this.latestProblemsLoad) this.linkableProblems.set(problems)
    } catch {
      if (load === this.latestProblemsLoad) this.problemsLoadFailed.set(true)
    }
  }

  protected readonly linkProblem = (problemId: string): Promise<boolean> =>
    this.saveInPlace(() => this.actions.linkProblem(problemId))

  protected readonly saveFirstStep = (firstStep: string): Promise<boolean> =>
    this.saveInPlace(() => this.actions.saveFirstStep(firstStep))

  protected async chooseScale(scale: Scale): Promise<void> {
    const scaleKey = this.scaleKey()
    await this.actions.chooseScale(this.idea(), scale)
    this.forms.close(scaleKey)
    this.filledIn.emit()
  }

  private async saveInPlace(save: () => Promise<boolean>): Promise<boolean> {
    const saved = await save()
    if (saved) this.filledIn.emit()
    return saved
  }
}
