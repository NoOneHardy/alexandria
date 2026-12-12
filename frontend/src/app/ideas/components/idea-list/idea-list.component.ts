import {Component, inject, signal} from '@angular/core'
import {toSignal} from '@angular/core/rxjs-interop'
import {FormControl, ReactiveFormsModule} from '@angular/forms'
import {MatFormField, MatHint, MatLabel} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import {GroupIdeasByStagePipe} from '../../pipes/group-ideas-by-stage.pipe'
import {SearchIdeasPipe} from '../../pipes/search-ideas.pipe'
import {IdeasService} from '../../services/ideas.service'
import {CaptureIdeaComponent} from '../capture-idea/capture-idea.component'
import {IdeaCardComponent} from '../idea-card/idea-card.component'

@Component({
  selector: 'alx-idea-list',
  imports: [
    CaptureIdeaComponent,
    GroupIdeasByStagePipe,
    IdeaCardComponent,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    ReactiveFormsModule,
    SearchIdeasPipe
  ],
  templateUrl: './idea-list.component.html',
  styleUrl: './idea-list.component.scss'
})
export class IdeaListComponent {
  private readonly ideas = inject(IdeasService)
  protected readonly ideaList = this.ideas.ideas
  protected readonly searchControl = new FormControl('', {nonNullable: true})
  protected readonly search = toSignal(this.searchControl.valueChanges, {
    initialValue: ''
  })
  protected readonly loadFailed = signal(false)

  constructor() {
    this.ideas.load().catch(() => {
      this.loadFailed.set(true)
    })
  }
}
