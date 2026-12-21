import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  inject,
  Injector,
  linkedSignal,
  signal,
  viewChild
} from '@angular/core'
import {form, FormField} from '@angular/forms/signals'
import {MatButton} from '@angular/material/button'
import {MatFormField, MatHint, MatLabel} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import {MatOption, MatSelect} from '@angular/material/select'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import type {Idea} from '@alexandria/common/idea-schema'
import {ideaTypeSchema} from '@alexandria/common/idea-type-schema'
import {isMergeableIdea} from '@alexandria/common/is-mergeable-idea'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import {ProposalIdeasPipe} from '../../../shared/pipes/proposal-ideas.pipe'
import {ProposalsService} from '../../../shared/services/proposals.service'
import {VillageFallbackService} from '../../../shared/services/village-fallback.service'
import type {IdeaListFilter} from '../../models/idea-list-filter'
import {FilterIdeasPipe} from '../../pipes/filter-ideas.pipe'
import {GroupIdeasByStagePipe} from '../../pipes/group-ideas-by-stage.pipe'
import {ProblemFilterOptionsPipe} from '../../pipes/problem-filter-options.pipe'
import {IdeasService} from '../../services/ideas.service'
import {CaptureIdeaComponent} from '../capture-idea/capture-idea.component'
import {IdeaCardComponent} from '../idea-card/idea-card.component'
import {MergeIdeasComponent} from '../merge-ideas/merge-ideas.component'

@Component({
  selector: 'alx-idea-list',
  imports: [
    CaptureIdeaComponent,
    FilterIdeasPipe,
    FormField,
    GroupIdeasByStagePipe,
    IdeaCardComponent,
    MatButton,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    MatOption,
    MatSelect,
    MergeIdeasComponent,
    PageFocusDirective,
    ProblemFilterOptionsPipe
  ],
  providers: [ProposalIdeasPipe],
  templateUrl: './idea-list.component.html',
  styleUrl: './idea-list.component.scss'
})
export class IdeaListComponent {
  private readonly ideas = inject(IdeasService)
  private readonly villageFallback = inject(VillageFallbackService)
  private readonly proposals = inject(ProposalsService)
  private readonly proposalIdeas = inject(ProposalIdeasPipe)
  protected readonly villageUnavailable =
    this.villageFallback.villageUnavailable
  protected readonly ideaList = this.ideas.ideas
  protected readonly ideasLoading = this.ideas.loading
  protected readonly ideaTypes = ideaTypeSchema.options
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
  protected readonly filterForm = form(
    signal<IdeaListFilter>({search: '', ideaType: null, problemId: null})
  )
  protected readonly filter = computed(() => this.filterForm().value())
  protected readonly isFiltered = computed(() => {
    const {search, ideaType, problemId} = this.filter()
    return search.trim() !== '' || ideaType !== null || problemId !== null
  })
  protected readonly merging = signal(false)
  private readonly mergeSelection = linkedSignal<
    Idea[],
    Record<string, boolean>
  >({
    source: () => this.ideaList().filter(isMergeableIdea),
    computation: (mergeableIdeas, previous) =>
      Object.fromEntries(
        mergeableIdeas.map(({id}) => [id, previous?.value[id] ?? false])
      )
  })
  protected readonly mergeSelectionForm = form(this.mergeSelection)
  protected readonly originals = computed(() =>
    this.ideaList().filter(({id}) => this.mergeSelection()[id])
  )
  private readonly mergeButton = viewChild('mergeButton', {
    read: MatButton
  })
  private readonly injector = inject(Injector)
  protected readonly loadFailed = signal(false)
  private readonly openProposals = signal<Proposal[]>([])
  protected readonly openProposalsLoadFailed = signal(false)
  protected readonly ideaIdsWithOpenProposals = computed(
    (): ReadonlySet<string> =>
      new Set(
        this.openProposals()
          .flatMap((proposal) => this.proposalIdeas.transform(proposal))
          .flatMap(({id}) => (id === null ? [] : [id]))
      )
  )

  constructor() {
    this.ideas.load().catch(() => {
      this.loadFailed.set(true)
    })
    this.proposals.listOpen().then(
      (openProposals) => {
        this.openProposals.set(openProposals)
      },
      () => {
        this.openProposalsLoadFailed.set(true)
      }
    )
    inject(DestroyRef).onDestroy(() => {
      this.villageFallback.dismissNotice()
    })
  }
  protected cancelMerge(): void {
    this.merging.set(false)
    this.mergeSelection.update((selection) =>
      Object.fromEntries(Object.keys(selection).map((id) => [id, false]))
    )
    afterNextRender(() => this.mergeButton()?.focus(), {
      injector: this.injector
    })
  }
}
