import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  type ElementRef,
  inject,
  Injector,
  signal,
  viewChild
} from '@angular/core'
import {RouterLink} from '@angular/router'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import {DayLabelPipe} from '../../../shared/pipes/day-label.pipe'
import {IdeaBuildingPipe} from '../../../shared/pipes/idea-building.pipe'
import {FROM_PROPOSALS} from '../../../shared/services/from-proposals'
import {IdeasService} from '../../../shared/services/ideas.service'
import {ProposalsService} from '../../../shared/services/proposals.service'
import {listProposals} from '../../services/list-proposals'

/** The open Proposals, each leading to the place where it is decided. */
@Component({
  selector: 'alx-open-proposals',
  imports: [
    BuildingComponent,
    DayLabelPipe,
    IconComponent,
    IdeaBuildingPipe,
    PageFocusDirective,
    RouterLink
  ],
  templateUrl: './open-proposals.component.html',
  styleUrl: './open-proposals.component.scss'
})
export class OpenProposalsComponent {
  private readonly ideas = inject(IdeasService)
  private readonly proposalsService = inject(ProposalsService)
  private readonly injector = inject(Injector)
  private readonly destroyRef = inject(DestroyRef)
  private readonly heading =
    viewChild<ElementRef<HTMLHeadingElement>>('heading')
  private latestLoadNumber = 0
  protected readonly mergeQuery = {from: FROM_PROPOSALS}
  protected readonly placeholders = Array.from({length: 4}, (_, row) => row)
  protected readonly state = signal<
    'loading' | 'loaded' | 'not-loaded' | 'proposals-not-loaded'
  >('loading')
  private readonly openProposals = signal<Proposal[]>([])
  protected readonly proposals = computed(() =>
    listProposals(this.openProposals(), this.ideas.ideas())
  )

  constructor() {
    void this.load()
  }

  protected async retry(): Promise<void> {
    await this.load()
    // The button is gone with what it stood in.
    if (this.destroyRef.destroyed) return
    afterNextRender(() => this.heading()?.nativeElement.focus(), {
      injector: this.injector
    })
  }

  private async load(): Promise<void> {
    const loadNumber = ++this.latestLoadNumber
    this.state.set('loading')
    const [ideasRead, proposalsRead] = await Promise.allSettled([
      this.ideas.load(),
      this.proposalsService.listOpen()
    ])
    if (loadNumber !== this.latestLoadNumber) return
    if (ideasRead.status === 'rejected') this.state.set('not-loaded')
    else if (proposalsRead.status === 'rejected') {
      this.state.set('proposals-not-loaded')
    } else {
      this.openProposals.set(proposalsRead.value)
      this.state.set('loaded')
    }
  }
}
