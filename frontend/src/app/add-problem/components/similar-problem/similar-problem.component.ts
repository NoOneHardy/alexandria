import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  TemplateRef,
  viewChild
} from '@angular/core'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {LinkedIdeasComponent} from '../../../shared/components/linked-ideas/linked-ideas.component'
import {IdeaCountPipe} from '../../../shared/pipes/idea-count.pipe'
import {RoutedDialogService} from '../../../shared/services/routed-dialog.service'
import {SheetService} from '../../../shared/services/sheet.service'
import {OtherProblemsService} from '../../services/other-problems.service'

const STATE_HEADINGS = {
  loading: 'Loading the Problem',
  gone: 'This Problem is gone',
  'not-loaded': 'This Problem can’t be loaded right now'
}

/**
 * Another Problem over the form for a new one, to read and to go to instead. It
 * has an address of its own, so the browser's Back returns to the form.
 */
@Component({
  selector: 'alx-similar-problem',
  imports: [IconComponent, IdeaCountPipe, LinkedIdeasComponent],
  templateUrl: './similar-problem.component.html',
  styleUrl: './similar-problem.component.scss'
})
export class SimilarProblemComponent {
  private readonly dialogs = inject(RoutedDialogService)
  private readonly destroyRef = inject(DestroyRef)
  private readonly others = inject(OtherProblemsService)
  private readonly sheets = inject(SheetService)
  readonly problemId = input.required<string>()
  private leaving = false
  private readonly content = viewChild.required(TemplateRef)
  private readonly missingState = signal<keyof typeof STATE_HEADINGS>('loading')
  protected readonly street = computed(() =>
    this.others.findStreet(this.problemId())
  )
  protected readonly heading = computed(
    () => this.street()?.problem.title ?? STATE_HEADINGS[this.missingState()]
  )

  constructor() {
    // A Problem added after the form was opened, such as the one that holds a
    // Title taken meanwhile, isn't among those the form knows.
    effect(() => {
      if (this.street() === undefined) void this.loadAgain(this.problemId())
    })
    afterNextRender(() => {
      this.show()
    })
  }

  protected close(): void {
    this.leaving = true
    void this.sheets.closeInside('add-problem')
  }

  protected openInstead(): void {
    // A second quick press would go back once more.
    if (this.leaving) return
    this.leaving = true
    void this.sheets.closeAndOpen(['/problems', this.problemId()])
  }

  private async loadAgain(problemId: string): Promise<void> {
    this.missingState.set('loading')
    const loaded = await this.others.load()
    // Forward can lead to another Problem before this answer is in.
    if (problemId !== this.problemId()) return
    this.missingState.set(loaded ? 'gone' : 'not-loaded')
  }

  private show(): void {
    const opened = this.dialogs.open(
      this.content(),
      () => {
        this.close()
      },
      {
        ariaLabelledBy: 'similar-problem-title',
        autoFocus: 'first-heading',
        panelClass: ['alx-dialog', 'alx-dialog-idea']
      }
    )
    this.destroyRef.onDestroy(() => {
      opened.close()
    })
  }
}
