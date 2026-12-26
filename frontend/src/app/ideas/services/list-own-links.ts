import type {Idea} from '@alexandria/common/idea-schema'
import {linkRelationshipSchema} from '@alexandria/common/link-relationship-schema'
import type {Link} from '@alexandria/common/link-schema'

const {'merged-from': mergedFrom, 'merged-into': mergedInto} =
  linkRelationshipSchema.enum

/** The Links of an Idea without those of a Merge, which stand at its top. */
export function listOwnLinks({links}: Pick<Idea, 'links'>): Link[] {
  return links.filter(
    ({relationship}) =>
      relationship !== mergedFrom && relationship !== mergedInto
  )
}
