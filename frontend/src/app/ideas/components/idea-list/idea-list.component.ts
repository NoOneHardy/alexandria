import {Component, computed, inject, signal} from '@angular/core'
import {toSignal} from '@angular/core/rxjs-interop'
import {FormControl, FormGroup, ReactiveFormsModule} from '@angular/forms'
import {MatFormField, MatHint, MatLabel} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import {MatOption, MatSelect} from '@angular/material/select'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {
  type IdeaType,
  ideaTypeSchema
} from '@alexandria/common/idea-type-schema'
import {map} from 'rxjs'
import type {IdeaListFilter} from '../../models/idea-list-filter'
import {CollectLinkedProblemsPipe} from '../../pipes/collect-linked-problems.pipe'
import {FilterIdeasPipe} from '../../pipes/filter-ideas.pipe'
import {GroupIdeasByStagePipe} from '../../pipes/group-ideas-by-stage.pipe'
import {IdeasService} from '../../services/ideas.service'
import {CaptureIdeaComponent} from '../capture-idea/capture-idea.component'
import {IdeaCardComponent} from '../idea-card/idea-card.component'

@Component({
  selector: 'alx-idea-list',
  imports: [
    CaptureIdeaComponent,
    CollectLinkedProblemsPipe,
    FilterIdeasPipe,
    GroupIdeasByStagePipe,
    IdeaCardComponent,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    MatOption,
    MatSelect,
    ReactiveFormsModule
  ],
  templateUrl: './idea-list.component.html',
  styleUrl: './idea-list.component.scss'
})
export class IdeaListComponent {
  private readonly ideas = inject(IdeasService)
  protected readonly ideaList = this.ideas.ideas
  protected readonly ideaTypes = ideaTypeSchema.options
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
  protected readonly filterForm = new FormGroup({
    search: new FormControl('', {nonNullable: true}),
    ideaType: new FormControl<IdeaType | null>(null),
    problemId: new FormControl<string | null>(null)
  })
  protected readonly filter = toSignal(
    this.filterForm.valueChanges.pipe(
      map((): IdeaListFilter => this.filterForm.getRawValue())
    ),
    {initialValue: this.filterForm.getRawValue()}
  )
  protected readonly isFiltered = computed(() => {
    const {search, ideaType, problemId} = this.filter()
    return search.trim() !== '' || ideaType !== null || problemId !== null
  })
  protected readonly loadFailed = signal(false)

  constructor() {
    this.ideas.load().catch(() => {
      this.loadFailed.set(true)
    })
  }
}
