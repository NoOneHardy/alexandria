import {Component, inject, signal} from '@angular/core'
import {RouterLink} from '@angular/router'
import {IDEA_TYPE_LABELS} from '../../models/idea-type-labels'
import {HasRefutedAssumptionPipe} from '../../pipes/has-refuted-assumption.pipe'
import {StageLabelPipe} from '../../pipes/stage-label.pipe'
import {IdeasService} from '../../services/ideas.service'
import {CaptureIdeaComponent} from '../capture-idea/capture-idea.component'
import {LifecycleProgressComponent} from '../lifecycle-progress/lifecycle-progress.component'

@Component({
  selector: 'alx-idea-list',
  imports: [
    CaptureIdeaComponent,
    HasRefutedAssumptionPipe,
    LifecycleProgressComponent,
    RouterLink,
    StageLabelPipe
  ],
  templateUrl: './idea-list.component.html',
  styleUrl: './idea-list.component.scss'
})
export class IdeaListComponent {
  private readonly ideas = inject(IdeasService)
  protected readonly ideaList = this.ideas.ideas
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
  protected readonly loadFailed = signal(false)

  constructor() {
    this.ideas.load().catch(() => {
      this.loadFailed.set(true)
    })
  }
}
