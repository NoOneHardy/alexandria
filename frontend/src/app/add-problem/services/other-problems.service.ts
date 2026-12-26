import {computed, inject, Injectable, signal} from '@angular/core'
import type {ProblemStreet} from '../../shared/models/problem-street'
import {ProblemStreetsService} from '../../shared/services/problem-streets.service'

/**
 * The Problems there are already, with their Ideas, as they were when one form
 * opened. Nothing in the form may wait for them. Each form provides its own.
 */
@Injectable()
export class OtherProblemsService {
  private readonly service = inject(ProblemStreetsService)
  private readonly loadedStreets = signal<readonly ProblemStreet[]>([])
  readonly problems = computed(() =>
    this.loadedStreets().map(({problem}) => problem)
  )
  private readonly loadState = signal<'loading' | 'not-loaded' | 'loaded'>(
    'loading'
  )
  readonly state = this.loadState.asReadonly()
  private latestLoadNumber = 0

  /** Resolves to whether they are as new as this load. */
  async load(): Promise<boolean> {
    const loadNumber = ++this.latestLoadNumber
    try {
      const streets = await this.service.list()
      if (loadNumber === this.latestLoadNumber) {
        this.loadedStreets.set(streets)
        this.loadState.set('loaded')
      }
      return true
    } catch {
      // Problems from before are better than none.
      if (loadNumber === this.latestLoadNumber && this.state() !== 'loaded') {
        this.loadState.set('not-loaded')
      }
      return false
    }
  }

  findStreet(problemId: string): ProblemStreet | undefined {
    return this.loadedStreets().find(({problem}) => problem.id === problemId)
  }
}
