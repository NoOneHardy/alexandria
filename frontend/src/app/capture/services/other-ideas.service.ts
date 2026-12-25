import {inject, Injectable, signal} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'
import {IdeasService} from '../../shared/services/ideas.service'

/**
 * The Ideas there are already, as they were when one capture form opened.
 * Nothing in the form may wait for them. Each form provides its own.
 */
@Injectable()
export class OtherIdeasService {
  private readonly service = inject(IdeasService)
  private readonly loadedIdeas = signal<readonly Idea[]>([])
  readonly ideas = this.loadedIdeas.asReadonly()
  private readonly loadState = signal<'loading' | 'not-loaded' | 'loaded'>(
    'loading'
  )
  readonly state = this.loadState.asReadonly()

  load(): void {
    this.service.list().then(
      (ideas) => {
        this.loadedIdeas.set(ideas)
        this.loadState.set('loaded')
      },
      () => {
        this.loadState.set('not-loaded')
      }
    )
  }
}
