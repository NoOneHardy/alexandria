import {Component, computed, inject, signal} from '@angular/core'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import {IdeasService} from '../../services/ideas.service'
import {CaptureIdeaComponent} from '../capture-idea/capture-idea.component'
import {IdeaCardComponent} from '../idea-card/idea-card.component'

const {shelved} = ideaStageSchema.enum

@Component({
  selector: 'alx-idea-list',
  imports: [CaptureIdeaComponent, IdeaCardComponent],
  templateUrl: './idea-list.component.html',
  styleUrl: './idea-list.component.scss'
})
export class IdeaListComponent {
  private readonly ideas = inject(IdeasService)
  protected readonly ideaList = this.ideas.ideas
  protected readonly activeIdeas = computed(() =>
    this.ideaList().filter(({stage}) => stage !== shelved)
  )
  protected readonly shelvedIdeas = computed(() =>
    this.ideaList().filter(({stage}) => stage === shelved)
  )
  protected readonly loadFailed = signal(false)

  constructor() {
    this.ideas.load().catch(() => {
      this.loadFailed.set(true)
    })
  }
}
