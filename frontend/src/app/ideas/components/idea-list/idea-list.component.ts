import {Component, DestroyRef, computed, inject, signal} from '@angular/core'
import {form, FormField} from '@angular/forms/signals'
import {MatFormField, MatHint, MatLabel} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import {MatOption, MatSelect} from '@angular/material/select'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {ideaTypeSchema} from '@alexandria/common/idea-type-schema'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import {VillageFallbackService} from '../../../shared/services/village-fallback.service'
import type {IdeaListFilter} from '../../models/idea-list-filter'
import {FilterIdeasPipe} from '../../pipes/filter-ideas.pipe'
import {GroupIdeasByStagePipe} from '../../pipes/group-ideas-by-stage.pipe'
import {ProblemFilterOptionsPipe} from '../../pipes/problem-filter-options.pipe'
import {IdeasService} from '../../services/ideas.service'
import {CaptureIdeaComponent} from '../capture-idea/capture-idea.component'
import {IdeaCardComponent} from '../idea-card/idea-card.component'

@Component({
  selector: 'alx-idea-list',
  imports: [
    CaptureIdeaComponent,
    FilterIdeasPipe,
    FormField,
    GroupIdeasByStagePipe,
    IdeaCardComponent,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    MatOption,
    MatSelect,
    PageFocusDirective,
    ProblemFilterOptionsPipe
  ],
  templateUrl: './idea-list.component.html',
  styleUrl: './idea-list.component.scss'
})
export class IdeaListComponent {
  private readonly ideas = inject(IdeasService)
  private readonly villageFallback = inject(VillageFallbackService)
  protected readonly villageUnavailable =
    this.villageFallback.villageUnavailable
  protected readonly ideaList = this.ideas.ideas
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
  protected readonly loadFailed = signal(false)

  constructor() {
    this.ideas.load().catch(() => {
      this.loadFailed.set(true)
    })
    inject(DestroyRef).onDestroy(() => {
      this.villageFallback.dismissNotice()
    })
  }
}
