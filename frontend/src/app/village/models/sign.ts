import type {Building} from '@alexandria/common/building-schema'
import type {VillagePosition} from '@alexandria/common/village-position-schema'

/** What a sign names: a Neighbourhood or the Brickyard. */
export interface Sign {
  /** Null for the Brickyard, which has no Problem to open. */
  problemId: string | null
  title: string
  buildings: readonly Building[]
  middle: VillagePosition
  /** From the middle to its outermost Buildings, across and in depth. */
  halfWidth: number
  halfDepth: number
}
