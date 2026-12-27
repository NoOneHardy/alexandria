import {signal} from '@angular/core'
import type {Proposal} from '@alexandria/common/proposal-schema'
import type {ProposalsService} from './proposals.service'

/**
 * Reads the open Proposals for a page that also works without them. Only the
 * answer of the newest load counts.
 */
export function createOpenProposalsLoader(
  proposals: Pick<ProposalsService, 'listOpen'>
) {
  const openProposals = signal<Proposal[]>([])
  const loadFailed = signal(false)
  const loading = signal(false)
  let latestLoadNumber = 0
  return {
    openProposals: openProposals.asReadonly(),
    loadFailed: loadFailed.asReadonly(),
    loading: loading.asReadonly(),
    /** Resolves to whether they could be loaded. */
    load: async (): Promise<boolean> => {
      const loadNumber = ++latestLoadNumber
      loading.set(true)
      const read = await proposals.listOpen().catch(() => null)
      if (loadNumber === latestLoadNumber) {
        // The ones known before a failure may have been decided since.
        openProposals.set(read ?? [])
        loadFailed.set(read === null)
        loading.set(false)
      }
      return read !== null
    }
  }
}
