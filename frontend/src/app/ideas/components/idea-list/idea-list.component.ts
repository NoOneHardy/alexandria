import {Component, inject} from '@angular/core'
import {IDEA_TYPE_LABELS} from '../../models/idea-type-labels'
import {IdeasService} from '../../services/ideas.service'
import {CaptureIdeaComponent} from '../capture-idea/capture-idea.component'

@Component({
  selector: 'alx-idea-list',
  imports: [CaptureIdeaComponent],
  templateUrl: './idea-list.component.html'
})
export class IdeaListComponent {
  private readonly ideas = inject(IdeasService)
  protected readonly ideaList = this.ideas.ideas
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS

  constructor() {
    void this.ideas.load()
  }
}
