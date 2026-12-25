import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
  type Signal,
  signal,
  viewChild
} from '@angular/core'
import {MatButton} from '@angular/material/button'
import {
  MatButtonToggle,
  MatButtonToggleGroup
} from '@angular/material/button-toggle'
import type {Idea} from '@alexandria/common/idea-schema'
import {MAX_HEADING_DEPTH} from '@alexandria/common/max-heading-depth'
import {CopyButtonComponent} from '../../../shared/components/copy-button/copy-button.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import type {CopyOutcome} from '../../../shared/models/copy-outcome'
import {listChangesSinceGraduation} from '../../services/list-changes-since-graduation'
import {parseMarkdown} from '../../services/parse-markdown'
import {readInlineText} from '../../services/read-inline-text'
import {shortenMarkdown} from '../../services/shorten-markdown'
import {MarkdownBlocksComponent} from '../markdown-blocks/markdown-blocks.component'

type BriefVersion = 'agent' | 'generated'

const SHORTENED_MAX_LENGTH = 620
const COUNTED_WORDS_STEP = 50
const changeList = new Intl.ListFormat('en', {type: 'conjunction'})

/**
 * The Hand-off Brief of a Ready or Graduated Idea as a formatted document,
 * shortened at first. It can be copied whole as Markdown.
 */
@Component({
  selector: 'alx-idea-hand-off-brief',
  imports: [
    CopyButtonComponent,
    IconComponent,
    MarkdownBlocksComponent,
    MatButton,
    MatButtonToggle,
    MatButtonToggleGroup
  ],
  templateUrl: './idea-hand-off-brief.component.html',
  styleUrl: './idea-hand-off-brief.component.scss'
})
export class IdeaHandOffBriefComponent {
  readonly idea = input.required<Idea>()
  /** The level of the topmost headings in the document. */
  readonly topHeadingLevel = input.required<number>()
  /** Whether copying is the next action of the screen, which gets the filled button. */
  readonly leads = input.required<boolean>()
  /** The History is wanted; the button that asked gets the focus back. */
  readonly historyRequested = output<HTMLElement>()
  private readonly injector = inject(Injector)
  private readonly rawMarkdown =
    viewChild<ElementRef<HTMLPreElement>>('rawMarkdown')
  private readonly historyOpener = viewChild<
    unknown,
    ElementRef<HTMLButtonElement>
  >('historyOpener', {read: ElementRef})
  private readonly showAllButton = viewChild<
    unknown,
    ElementRef<HTMLButtonElement>
  >('showAll', {read: ElementRef})
  private readonly showLessButton = viewChild<
    unknown,
    ElementRef<HTMLButtonElement>
  >('showLess', {read: ElementRef})

  private readonly agentText = computed(
    () => this.idea().agentHandOffBrief?.text ?? null
  )
  // An Agent's version comes first, also when it is attached while the
  // generated one is shown.
  protected readonly version = linkedSignal<string | null, BriefVersion>({
    source: this.agentText,
    computation: (agentText) => (agentText === null ? 'generated' : 'agent')
  })
  protected readonly shownWhole = linkedSignal({
    source: this.version,
    computation: () => false
  })
  protected readonly showsMarkdown = signal(false)
  protected readonly markdown = computed(() => {
    const text =
      this.version() === 'agent' ? this.agentText() : this.idea().handOffBrief
    return text ?? ''
  })
  protected readonly copyBlocked = linkedSignal({
    source: this.markdown,
    computation: () => false
  })
  // The page already has the Title of the Idea as its heading.
  private readonly blocks = computed(() => {
    const blocks = parseMarkdown(this.markdown())
    const [first] = blocks
    return first?.kind === 'heading' &&
      readInlineText(first.content).trim() === this.idea().title
      ? blocks.slice(1)
      : blocks
  })
  private readonly shortenedBlocks = computed(() =>
    shortenMarkdown(this.blocks(), SHORTENED_MAX_LENGTH)
  )
  protected readonly isLong = computed(
    () => this.shortenedBlocks() !== this.blocks()
  )
  protected readonly shownBlocks = computed(() =>
    this.shownWhole() ? this.blocks() : this.shortenedBlocks()
  )
  protected readonly headingShift = computed(() => {
    const levels = this.blocks().flatMap((block) =>
      block.kind === 'heading' ? [block.level] : []
    )
    return this.topHeadingLevel() - Math.min(...levels, MAX_HEADING_DEPTH)
  })
  protected readonly wordCount = computed(() => {
    const words = this.markdown().trim().split(/\s+/).length
    return Math.max(
      Math.round(words / COUNTED_WORDS_STEP) * COUNTED_WORDS_STEP,
      COUNTED_WORDS_STEP
    )
  })
  // The generated version is what Graduation kept, so only it can fall behind.
  protected readonly changesSinceGraduation = computed(() => {
    const changes =
      this.version() === 'generated'
        ? listChangesSinceGraduation(this.idea())
        : []
    return changes.length === 0 ? null : changeList.format(changes)
  })

  protected requestHistory(): void {
    const opener = this.historyOpener()?.nativeElement
    if (opener !== undefined) this.historyRequested.emit(opener)
  }

  protected showWhole(): void {
    this.shownWhole.set(true)
    this.focusOnceRendered(this.showLessButton)
  }

  protected shorten(): void {
    this.shownWhole.set(false)
    this.focusOnceRendered(this.showAllButton)
  }

  protected switchFormat(): void {
    this.showsMarkdown.update((shown) => !shown)
    this.copyBlocked.set(false)
  }

  // Without the clipboard, the person can still copy the selected Markdown.
  protected showCopyOutcome(outcome: CopyOutcome): void {
    this.copyBlocked.set(outcome === 'failed')
    if (outcome === 'copied') return
    this.showsMarkdown.set(true)
    afterNextRender(
      () => {
        const element = this.rawMarkdown()?.nativeElement
        if (element === undefined) return
        element.focus()
        element.ownerDocument.getSelection()?.selectAllChildren(element)
      },
      {injector: this.injector}
    )
  }

  private focusOnceRendered(
    button: Signal<ElementRef<HTMLButtonElement> | undefined>
  ): void {
    afterNextRender(() => button()?.nativeElement.focus(), {
      injector: this.injector
    })
  }
}
