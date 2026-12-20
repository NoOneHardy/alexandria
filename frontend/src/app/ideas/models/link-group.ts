import type {LinkReading} from '@alexandria/common/link-reading-schema'
import type {Link} from '@alexandria/common/link-schema'

export interface LinkGroup {
  reading: LinkReading
  label: string
  links: Link[]
}
