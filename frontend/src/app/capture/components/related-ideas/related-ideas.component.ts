import {
  afterRenderEffect,
  Component,
  computed,
  DOCUMENT,
  type ElementRef,
  inject,
  input,
  signal,
  viewChild,
  viewChildren
} from '@angular/core'
import {LINK_RELATIONSHIP_LABELS} from '@alexandria/common/link-relationship-labels'
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {IdeaBuildingPipe} from '../../../shared/pipes/idea-building.pipe'
import {CaptureDraftService} from '../../services/capture-draft.service'
import {OtherIdeasService} from '../../../shared/services/other-ideas.service'
import {RelatedIdeasService} from '../../services/related-ideas.service'

const ENOUGH_IN_SIGHT = 0.6

/** The Ideas related to the one being written. Each row opens its Idea over the form. */
@Component({
  selector: 'alx-related-ideas',
  imports: [BuildingComponent, IconComponent, IdeaBuildingPipe],
  templateUrl: './related-ideas.component.html',
  styleUrl: './related-ideas.component.scss',
  host: {'[class.empty]': 'empty()'}
})
export class RelatedIdeasComponent {
  private readonly document = inject(DOCUMENT)
  private readonly related = inject(RelatedIdeasService)
  protected readonly drafts = inject(CaptureDraftService)
  protected readonly state = inject(OtherIdeasService).state
  protected readonly relatedIdeas = this.related.relatedIdeas
  /** While the Idea is captured, no Link can be chosen any more. */
  readonly disabled = input.required<boolean>()
  /** The part of the form that scrolls, with this list in it. */
  readonly scrollArea = input.required<HTMLElement>()
  protected readonly labels = LINK_RELATIONSHIP_LABELS
  private readonly section =
    viewChild.required<ElementRef<HTMLElement>>('section')
  private readonly rows = viewChildren<ElementRef<HTMLElement>>('row')
  private readonly firstRow = computed(() => this.rows()[0]?.nativeElement)
  protected readonly countText = computed(() => {
    const count = this.relatedIdeas().length
    if (count === 0) return ''
    return count === 1 ? '1 related Idea' : `${String(count)} related Ideas`
  })
  protected readonly empty = computed(
    () => this.state() === 'loaded' && this.relatedIdeas().length === 0
  )
  private readonly belowSight = signal(false)
  /** How many there are, while they are below the visible part of the form. */
  readonly countBelow = computed(() =>
    this.belowSight() ? this.relatedIdeas().length : 0
  )

  constructor() {
    afterRenderEffect((onCleanup) => {
      const row = this.firstRow()
      if (row === undefined) {
        this.belowSight.set(false)
        return
      }
      const observer = new IntersectionObserver(
        (entries) => {
          const entry = entries.at(-1)
          if (entry !== undefined) this.belowSight.set(this.isBelowSight(entry))
        },
        {root: this.document, threshold: [0, ENOUGH_IN_SIGHT, 1]}
      )
      observer.observe(row)
      onCleanup(() => {
        observer.disconnect()
      })
    })
  }

  /** Scrolls to the list and goes on there. */
  reveal(): void {
    this.section().nativeElement.scrollIntoView({block: 'start'})
    this.firstRow()?.focus({preventScroll: true})
  }

  protected open(ideaId: string): void {
    if (!this.disabled()) this.related.open(ideaId)
  }

  private isBelowSight({
    intersectionRatio,
    boundingClientRect
  }: IntersectionObserverEntry): boolean {
    return (
      intersectionRatio < ENOUGH_IN_SIGHT &&
      boundingClientRect.bottom > this.scrollArea().getBoundingClientRect().top
    )
  }
}
