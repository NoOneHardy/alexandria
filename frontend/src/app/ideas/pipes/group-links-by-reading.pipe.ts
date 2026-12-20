import {Pipe, type PipeTransform} from '@angular/core'
import {LINK_READING_LABELS} from '@alexandria/common/link-reading-labels'
import {linkReadingSchema} from '@alexandria/common/link-reading-schema'
import type {Link} from '@alexandria/common/link-schema'
import type {LinkGroup} from '../models/link-group'

@Pipe({name: 'groupLinksByReading'})
export class GroupLinksByReadingPipe implements PipeTransform {
  transform(links: Link[]): LinkGroup[] {
    return linkReadingSchema.options
      .map((reading) => ({
        reading,
        label: LINK_READING_LABELS[reading],
        links: links.filter((link) => link.reading === reading)
      }))
      .filter(({links: grouped}) => grouped.length > 0)
  }
}
