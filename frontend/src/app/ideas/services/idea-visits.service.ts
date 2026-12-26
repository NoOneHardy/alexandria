import {DOCUMENT, Injectable, inject, signal} from '@angular/core'
import type {Contribution} from '@alexandria/common/contribution-schema'
import type {Idea} from '@alexandria/common/idea-schema'

const FIRST_VISIT_STORAGE_KEY = 'alexandria-first-visit'
const IDEA_VISIT_STORAGE_PREFIX = 'alexandria-idea-visit:'

/**
 * Remembers per browser when each Idea was last opened, so that the list can
 * mark the Ideas that Agents changed since.
 */
@Injectable({providedIn: 'root'})
export class IdeaVisitsService {
  private readonly storage = inject(DOCUMENT).defaultView?.localStorage
  // An Idea that was never opened here counts as seen when this browser first
  // opened the app: otherwise a new browser would mark every Idea.
  private readonly firstVisit = this.readFirstVisit()
  private readonly lastVisits = signal(this.readLastVisits())

  rememberVisit(ideaId: string): void {
    const now = Date.now()
    this.storage?.setItem(IDEA_VISIT_STORAGE_PREFIX + ideaId, String(now))
    this.lastVisits.update((visits) => new Map(visits).set(ideaId, now))
  }

  /** Drops the visits of Ideas that are gone, so that they don't pile up. */
  forgetAllBut(ideaIds: readonly string[]): void {
    const kept = new Set(ideaIds)
    const gone = [...this.lastVisits().keys()].filter((id) => !kept.has(id))
    if (gone.length === 0) return
    for (const id of gone) {
      this.storage?.removeItem(IDEA_VISIT_STORAGE_PREFIX + id)
    }
    this.lastVisits.update(
      (visits) => new Map([...visits].filter(([id]) => kept.has(id)))
    )
  }

  wasChangedByAgents(idea: Pick<Idea, 'id' | 'contributions'>): boolean {
    return this.listChangesByAgents(idea).length > 0
  }

  /** What Agents contributed since the last visit. */
  listChangesByAgents({
    id,
    contributions
  }: Pick<Idea, 'id' | 'contributions'>): Contribution[] {
    const lastVisit = this.lastVisits().get(id) ?? this.firstVisit
    return contributions.filter(
      ({agentClientId, createdAt}) =>
        agentClientId !== null &&
        createdAt !== null &&
        Date.parse(createdAt) > lastVisit
    )
  }

  private readFirstVisit(): number {
    const saved = readTime(this.storage?.getItem(FIRST_VISIT_STORAGE_KEY))
    if (saved !== null) return saved
    const now = Date.now()
    this.storage?.setItem(FIRST_VISIT_STORAGE_KEY, String(now))
    return now
  }

  private readLastVisits(): ReadonlyMap<string, number> {
    const visits = new Map<string, number>()
    const storage = this.storage
    if (!storage) return visits
    for (let index = 0; index < storage.length; index++) {
      const key = storage.key(index)
      if (!key?.startsWith(IDEA_VISIT_STORAGE_PREFIX)) continue
      const visit = readTime(storage.getItem(key))
      if (visit !== null) {
        visits.set(key.slice(IDEA_VISIT_STORAGE_PREFIX.length), visit)
      }
    }
    return visits
  }
}

function readTime(saved: string | null | undefined): number | null {
  const time = saved ? Number(saved) : Number.NaN
  return Number.isFinite(time) ? time : null
}
