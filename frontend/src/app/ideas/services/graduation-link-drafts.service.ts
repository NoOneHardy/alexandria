import {inject, Injectable, signal} from '@angular/core'
import {DraftService} from '../../shared/services/draft.service'
import {GRADUATION_KEY_PART} from './graduation-key-part'

/**
 * The link typed for an Idea that has not Graduated yet. The card of the start
 * page and the Idea's own page share it, and so does the plate below the next
 * Building, which follows it while it is typed.
 */
@Injectable({providedIn: 'root'})
export class GraduationLinkDraftsService {
  private readonly drafts = inject(DraftService)
  private readonly latestChange = signal(0)

  read(ideaId: string): string {
    // The drafts lie in the storage of the browser, which tells of no change.
    this.latestChange()
    return this.drafts.read(buildKey(ideaId)) ?? ''
  }

  keep(ideaId: string, typed: string): void {
    if (typed === '') this.drafts.discard(buildKey(ideaId))
    else this.drafts.keep(buildKey(ideaId), typed)
    this.latestChange.update((change) => change + 1)
  }

  discard(ideaId: string): void {
    this.keep(ideaId, '')
  }
}

function buildKey(ideaId: string): string {
  return `${ideaId}:${GRADUATION_KEY_PART}`
}
