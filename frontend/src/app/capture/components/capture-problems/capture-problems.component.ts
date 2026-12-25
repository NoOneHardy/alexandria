import {
  Component,
  computed,
  inject,
  input,
  signal,
  viewChild
} from '@angular/core'
import type {FieldTree} from '@angular/forms/signals'
import {MatIconButton} from '@angular/material/button'
import type {CaptureIdeaDraft} from '@alexandria/common/capture-idea-draft-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {ProblemSearchComponent} from '../../../shared/components/problem-search/problem-search.component'
import {ProblemsService} from '../../../shared/services/problems.service'
import {LinkPickerComponent} from '../link-picker/link-picker.component'

type LinkedProblem = CaptureIdeaDraft['problems'][number]

/**
 * The existing Problems that a new Idea will address. It edits the parent's
 * field in place, so they are linked when the Idea is captured.
 */
@Component({
  selector: 'alx-capture-problems',
  imports: [
    IconComponent,
    LinkPickerComponent,
    MatIconButton,
    ProblemSearchComponent
  ],
  templateUrl: './capture-problems.component.html',
  styleUrl: './capture-problems.component.scss',
  host: {class: 'alx-entries'}
})
export class CaptureProblemsComponent {
  private readonly problems = inject(ProblemsService)
  readonly field = input.required<FieldTree<LinkedProblem[]>>()
  private readonly picker = viewChild(LinkPickerComponent)
  protected readonly linked = computed(() => this.field()().value())
  private readonly allProblems = signal<Problem[]>([])
  protected readonly state = signal<'loading' | 'not-loaded' | 'loaded'>(
    'loading'
  )
  protected readonly unlinkedProblems = computed(() => {
    const linkedIds = new Set(this.linked().map(({id}) => id))
    return this.allProblems().filter(({id}) => !linkedIds.has(id))
  })

  constructor() {
    this.problems.list().then(
      (problems) => {
        this.allProblems.set(problems)
        this.state.set('loaded')
      },
      () => {
        this.state.set('not-loaded')
      }
    )
  }

  protected link({id, title}: LinkedProblem): void {
    this.field()().value.update((linked) => [...linked, {id, title}])
    this.picker()?.close()
  }

  protected unlink(problemId: string): void {
    this.field()().value.update((linked) =>
      linked.filter(({id}) => id !== problemId)
    )
    this.picker()?.focusOpener()
  }
}
