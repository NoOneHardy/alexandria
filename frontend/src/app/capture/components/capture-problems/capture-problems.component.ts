import {
  afterNextRender,
  Component,
  computed,
  type ElementRef,
  inject,
  Injector,
  input,
  signal,
  viewChild
} from '@angular/core'
import type {FieldTree} from '@angular/forms/signals'
import {MatButton, MatIconButton} from '@angular/material/button'
import type {CaptureIdeaDraft} from '@alexandria/common/capture-idea-draft-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {ProblemSearchComponent} from '../../../shared/components/problem-search/problem-search.component'
import {ProblemsService} from '../../../shared/services/problems.service'

type LinkedProblem = CaptureIdeaDraft['problems'][number]

/**
 * The existing Problems that a new Idea will address. It edits the parent's
 * field in place, so they are linked when the Idea is captured.
 */
@Component({
  selector: 'alx-capture-problems',
  imports: [IconComponent, MatButton, MatIconButton, ProblemSearchComponent],
  templateUrl: './capture-problems.component.html',
  styleUrl: './capture-problems.component.scss',
  host: {class: 'alx-entries'}
})
export class CaptureProblemsComponent {
  private readonly problems = inject(ProblemsService)
  private readonly injector = inject(Injector)
  readonly field = input.required<FieldTree<LinkedProblem[]>>()
  private readonly opener = viewChild('opener', {read: MatButton})
  private readonly search = viewChild<ElementRef<HTMLElement>>('search')
  protected readonly linked = computed(() => this.field()().value())
  private readonly allProblems = signal<Problem[]>([])
  protected readonly state = signal<'loading' | 'not-loaded' | 'loaded'>(
    'loading'
  )
  protected readonly searching = signal(false)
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

  protected openSearch(): void {
    this.searching.set(true)
    // Room for the matches below the field, not only the field itself.
    afterNextRender(
      () => this.search()?.nativeElement.scrollIntoView({block: 'start'}),
      {injector: this.injector}
    )
  }

  protected closeSearch(): void {
    this.searching.set(false)
    this.focusOpener()
  }

  // Closes the search alone: the sheet around it listens for Escape too.
  protected closeSearchOnEscape(event: Event): void {
    event.stopPropagation()
    this.closeSearch()
  }

  protected link({id, title}: LinkedProblem): void {
    this.field()().value.update((linked) => [...linked, {id, title}])
    this.closeSearch()
  }

  protected unlink(problemId: string): void {
    this.field()().value.update((linked) =>
      linked.filter(({id}) => id !== problemId)
    )
    this.focusOpener()
  }

  private focusOpener(): void {
    afterNextRender(() => this.opener()?.focus(), {injector: this.injector})
  }
}
