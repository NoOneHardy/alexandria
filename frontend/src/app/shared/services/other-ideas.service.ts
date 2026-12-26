import {inject, Injectable, signal} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'
import {IdeasService} from './ideas.service'

/**
 * The Ideas there are already, as they were when one form opened.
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

  private latestLoadNumber = 0

  load(): void {
    const loadNumber = ++this.latestLoadNumber
    this.service.list().then(
      (ideas) => {
        if (loadNumber !== this.latestLoadNumber) return
        this.loadedIdeas.set(ideas)
        this.loadState.set('loaded')
      },
      () => {
        // Ideas from before are better than none.
        if (loadNumber !== this.latestLoadNumber || this.state() === 'loaded') {
          return
        }
        this.loadState.set('not-loaded')
      }
    )
  }
}
