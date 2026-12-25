import {inject, Injectable} from '@angular/core'
import {
  type KeptCapture,
  keptCaptureSchema
} from '@alexandria/common/kept-capture-schema'
import {DraftService} from '../../shared/services/draft.service'

const CAPTURE_FORM_KEY = 'capture-idea'

/**
 * Carries an open capture form over the login page when the session ended.
 * Closing the form discards its text, so nothing is kept at any other time.
 */
@Injectable({providedIn: 'root'})
export class KeptCaptureService {
  private readonly drafts = inject(DraftService)

  keep(capture: KeptCapture): void {
    this.drafts.keep(CAPTURE_FORM_KEY, JSON.stringify(capture))
  }

  /** Hands it out once. */
  take(): KeptCapture | null {
    const kept = this.drafts.read(CAPTURE_FORM_KEY)
    this.drafts.discard(CAPTURE_FORM_KEY)
    if (kept === null) return null
    // An update of the app may have changed what a form holds.
    return keptCaptureSchema.safeParse(JSON.parse(kept)).data ?? null
  }
}
