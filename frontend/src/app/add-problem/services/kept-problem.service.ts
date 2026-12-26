import {inject, Injectable} from '@angular/core'
import {
  type KeptProblem,
  keptProblemSchema
} from '@alexandria/common/kept-problem-schema'
import {DraftService} from '../../shared/services/draft.service'

const ADD_PROBLEM_FORM_KEY = 'add-problem'

/**
 * Carries an open form for a new Problem over the login page when the session
 * ended. Closing the form discards its text, so nothing is kept at any other
 * time.
 */
@Injectable({providedIn: 'root'})
export class KeptProblemService {
  private readonly drafts = inject(DraftService)

  keep(problem: KeptProblem): void {
    this.drafts.keep(ADD_PROBLEM_FORM_KEY, JSON.stringify(problem))
  }

  /** Hands it out once. */
  take(): KeptProblem | null {
    const kept = this.drafts.read(ADD_PROBLEM_FORM_KEY)
    this.drafts.discard(ADD_PROBLEM_FORM_KEY)
    if (kept === null) return null
    // An update of the app may have changed what a form holds.
    return keptProblemSchema.safeParse(JSON.parse(kept)).data ?? null
  }
}
