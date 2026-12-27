import {computed, inject, Injectable, linkedSignal, signal} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {DraftService} from '../../shared/services/draft.service'
import {listIdeaNeeds} from '../../shared/services/list-idea-needs'
import {IdeasService} from '../../shared/services/ideas.service'
import {ProposalsService} from '../../shared/services/proposals.service'
import type {NeedsYouEntry} from '../models/needs-you-entry'
import {listNeedsYouEntries} from './list-needs-you-entries'

/**
 * What needs the person, and which of it the start page leads with. The order
 * is fixed when the page is opened, so that working through the entries never
 * jumps back. It outlives the page: coming back from an Idea goes on with the
 * same one, or with the one after it once that no longer needs anyone.
 */
@Injectable({providedIn: 'root'})
export class NeedsYouService {
  private readonly ideas = inject(IdeasService)
  private readonly proposals = inject(ProposalsService)
  private readonly drafts = inject(DraftService)
  private readonly writableOpenProposals = signal<Proposal[]>([])
  readonly openProposals = this.writableOpenProposals.asReadonly()
  private readonly writableProposalsLoadFailed = signal(false)
  readonly proposalsLoadFailed = this.writableProposalsLoadFailed.asReadonly()
  private readonly writableProposalsLoading = signal(false)
  readonly proposalsLoading = this.writableProposalsLoading.asReadonly()
  private readonly writableOpening = signal(false)
  /** While the page was opened and it isn't known yet what needs the person. */
  readonly opening = this.writableOpening.asReadonly()
  // What the person asked for on another page, to lead with once this one opens.
  private requestedKey: string | null = null
  private readonly writableOpened = signal(false)
  /** Whether it was ever known what needs the person. */
  readonly opened = this.writableOpened.asReadonly()
  private latestOpening = 0
  private latestProposalsLoad = 0
  // The 14 days of a Refuted Assumption are counted once per opening as well.
  private readonly writableOpenedAt = signal(Date.now())
  readonly openedAt = this.writableOpenedAt.asReadonly()
  private readonly sortedEntries = computed(() =>
    listNeedsYouEntries(
      this.ideas.ideas(),
      this.openProposals(),
      this.openedAt()
    )
  )
  // What comes up later goes to the end, and what was dealt with keeps its
  // place for the case that it is taken back.
  private readonly order = linkedSignal<NeedsYouEntry[], string[]>({
    source: this.sortedEntries,
    computation: (entries, previous) => {
      const known = previous?.value ?? []
      return [
        ...known,
        ...entries.map(({key}) => key).filter((key) => !known.includes(key))
      ]
    }
  })
  readonly entries = computed(() => {
    const order = this.order()
    return this.sortedEntries().toSorted(
      (one, other) => order.indexOf(one.key) - order.indexOf(other.key)
    )
  })
  /** The reason of every Idea that needs the person, by the Idea's id. */
  readonly needs = computed(() =>
    listIdeaNeeds(this.ideas.ideas(), this.openProposals(), this.openedAt())
  )
  // The Idea a Merge just made, which may not be in the list yet.
  private awaitedKey: string | null = null
  // An Idea that was dealt with stays until the person goes on.
  private readonly leadKey = linkedSignal<
    {entries: NeedsYouEntry[]; ideas: Idea[]},
    string | null
  >({
    source: () => ({entries: this.entries(), ideas: this.ideas.ideas()}),
    computation: ({entries, ideas}, previous) => {
      const key = previous?.value ?? null
      const stays =
        (key !== null && key === this.awaitedKey) ||
        entries.some((entry) => entry.key === key) ||
        ideas.some(({id}) => id === key)
      return stays ? key : (entries[0]?.key ?? null)
    }
  })
  /** The entry the page leads with, or the Idea of one that was dealt with. */
  readonly lead = computed(
    (): {
      key: string
      ideaId: string
      mergeProposalId: string | null
    } | null => {
      const key = this.leadKey()
      if (key === null) return null
      const entry = this.entries().find((listed) => listed.key === key)
      return {
        key,
        ideaId: entry?.ideaIds[0] ?? key,
        mergeProposalId: entry?.need.kind === 'merge' ? key : null
      }
    }
  )
  /** The entry after the one the page leads with, or null when it is the only one. */
  readonly next = computed(() => {
    const next = this.findEntryAfter(this.leadKey(), this.order())
    return next?.key === this.leadKey() ? null : next
  })
  /** The place of the one the page leads with, or null once it was dealt with. */
  readonly leadPosition = computed(() => {
    const index = this.entries().findIndex(({key}) => key === this.leadKey())
    return index < 0 ? null : index + 1
  })

  /**
   * Reads everything anew for the page and fixes the order. Rejects when the
   * Ideas could not be loaded; the Proposals may fail alone.
   */
  async open(): Promise<void> {
    const opening = ++this.latestOpening
    this.writableOpening.set(true)
    const [ideasLoad] = await Promise.allSettled([
      this.ideas.load(),
      this.loadProposals()
    ])
    if (opening !== this.latestOpening) return
    if (ideasLoad.status === 'fulfilled') {
      this.fixOrder()
      this.writableOpened.set(true)
    }
    this.writableOpening.set(false)
    if (ideasLoad.status === 'rejected') throw ideasLoad.reason
  }

  /** Reads everything again after a change. Rejects when any of it fails. */
  async refresh(): Promise<void> {
    try {
      const [, proposalsLoaded] = await Promise.all([
        this.ideas.load(),
        this.loadProposals()
      ])
      if (!proposalsLoaded) throw new Error('The Proposals could not be loaded')
    } finally {
      this.awaitedKey = null
    }
  }

  /** Resolves to whether they could be loaded. */
  async loadProposals(): Promise<boolean> {
    const load = ++this.latestProposalsLoad
    this.writableProposalsLoading.set(true)
    try {
      const openProposals = await this.proposals.listOpen()
      if (load !== this.latestProposalsLoad) return true
      this.writableOpenProposals.set(openProposals)
      this.writableProposalsLoadFailed.set(false)
      return true
    } catch {
      if (load !== this.latestProposalsLoad) return false
      // The ones known before may have been decided since.
      this.writableOpenProposals.set([])
      this.writableProposalsLoadFailed.set(true)
      return false
    } finally {
      if (load === this.latestProposalsLoad) {
        this.writableProposalsLoading.set(false)
      }
    }
  }

  showNext(): void {
    const next = this.next()
    if (next !== null) this.leadKey.set(next.key)
  }

  /**
   * Puts the Idea that a Merge made in the place of its Proposal, so that
   * "Next" goes on from there. The next `refresh` brings it into the list.
   */
  showNewIdea(ideaId: string): void {
    const proposalId = this.leadKey()
    this.awaitedKey = ideaId
    this.order.update((keys) =>
      keys.map((key) => (key === proposalId ? ideaId : key))
    )
    this.leadKey.set(ideaId)
  }

  /** Lets the page lead with this entry when it is opened next. */
  leadWith(key: string): void {
    this.requestedKey = key
  }

  private fixOrder(): void {
    const requested = this.requestedKey
    this.requestedKey = null
    // Its text waits for the person, also if the Idea needs nobody by now.
    const interrupted =
      requested === null && !this.opened() ? this.findInterruptedKey() : null
    const lead =
      requested ?? interrupted ?? (this.opened() ? this.leadKey() : null)
    const previousOrder = this.order()
    this.writableOpenedAt.set(Date.now())
    this.order.set(this.sortedEntries().map(({key}) => key))
    const stays =
      lead !== null &&
      (interrupted !== null || this.entries().some(({key}) => key === lead))
    this.leadKey.set(
      stays ? lead : (this.findEntryAfter(lead, previousOrder)?.key ?? null)
    )
  }

  // Back from logging in, the page leads with the Idea or the Merge Proposal
  // whose save the end of the session interrupted.
  private findInterruptedKey(): string | null {
    const [recordId] = this.drafts.readInterruptedForm()?.split(':') ?? []
    const known = [
      ...this.entries().map(({key}) => key),
      ...this.ideas.ideas().map(({id}) => id)
    ]
    return known.find((key) => key === recordId) ?? null
  }

  private findEntryAfter(
    key: string | null,
    order: readonly string[]
  ): NeedsYouEntry | null {
    const entries = this.entries()
    const place = key === null ? -1 : order.indexOf(key)
    return (
      entries.find((entry) => order.indexOf(entry.key) > place) ??
      entries[0] ??
      null
    )
  }
}
