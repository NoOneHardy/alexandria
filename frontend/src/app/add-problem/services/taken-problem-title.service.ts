import {inject, Injectable, signal} from '@angular/core'
import {isSameTitle} from '@alexandria/common/is-same-title'
import {OtherProblemsService} from './other-problems.service'
import {ProblemAddingService} from './problem-adding.service'

/**
 * Knows whether another Problem already has the Title of one form, and which.
 * Each form provides its own.
 */
@Injectable()
export class TakenProblemTitleService {
  private readonly additions = inject(ProblemAddingService)
  // Until they are loaded, only the server notices a taken Title.
  private readonly others = inject(OtherProblemsService)
  // The Title as it was when the person last paused or left the field.
  private readonly settledTitle = signal('')
  // What the server refused, which the Problems known here may not explain.
  private readonly refusal = signal<{title: string; holderId: string} | null>(
    null
  )

  /** From now on this Title is judged, until it changes. */
  settle(title: string): void {
    this.settledTitle.set(title)
  }

  rememberRefusal(title: string, holderId: string): void {
    this.refusal.set({title, holderId})
  }

  isKnownToBeTaken(title: string): boolean {
    return this.findKnownHolder(title) !== null
  }

  /** The ID of the Problem that has the Title. */
  findHolder(title: string): string | null {
    const refusal = this.refusal()
    return (
      this.findKnownHolder(title) ??
      (refusal !== null && isSameTitle(refusal.title, title)
        ? refusal.holderId
        : null)
    )
  }

  private findKnownHolder(title: string): string | null {
    if (title !== this.settledTitle()) return null
    const holder = this.others
      .problems()
      .find(
        (problem) =>
          isSameTitle(problem.title, title) &&
          !this.additions.isFromLostTry(problem)
      )
    return holder?.id ?? null
  }
}
