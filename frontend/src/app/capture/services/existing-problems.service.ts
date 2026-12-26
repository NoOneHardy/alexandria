import {computed, inject, Injectable, signal} from '@angular/core'
import type {Problem} from '@alexandria/common/problem-schema'
import {ProblemsService} from '../../shared/services/problems.service'
import {CaptureDraftService} from './capture-draft.service'
import {NewProblemsAddingService} from './new-problems-adding.service'

/** The Problems a new Idea can be linked to. Each form provides its own. */
@Injectable()
export class ExistingProblemsService {
  private readonly service = inject(ProblemsService)
  private readonly drafts = inject(CaptureDraftService)
  private readonly additions = inject(NewProblemsAddingService)
  private readonly loadedProblems = signal<readonly Problem[]>([])
  readonly problems = this.loadedProblems.asReadonly()
  /** Those that aren't linked yet, without one that a lost try saved. */
  readonly linkable = computed(() => {
    const linkedIds = new Set(this.drafts.problems().map(({id}) => id))
    return this.problems().filter(
      (problem) =>
        !linkedIds.has(problem.id) && !this.additions.isFromLostTry(problem)
    )
  })
  private readonly loadState = signal<'loading' | 'not-loaded' | 'loaded'>(
    'loading'
  )
  readonly state = this.loadState.asReadonly()
  private latestLoadNumber = 0

  async load(): Promise<void> {
    const loadNumber = ++this.latestLoadNumber
    this.loadState.set('loading')
    try {
      const problems = await this.service.list()
      if (loadNumber !== this.latestLoadNumber) return
      this.loadedProblems.set(problems)
      this.loadState.set('loaded')
    } catch {
      if (loadNumber === this.latestLoadNumber) this.loadState.set('not-loaded')
    }
  }
}
