import type {LinkRelationship} from '@alexandria/common/link-relationship-schema'
import type {Link} from '@alexandria/common/link-schema'

export interface LinkGroup {
  relationship: LinkRelationship
  label: string
  links: Link[]
}
