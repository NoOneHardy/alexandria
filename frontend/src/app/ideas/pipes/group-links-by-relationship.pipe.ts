import {Pipe, type PipeTransform} from '@angular/core'
import {LINK_RELATIONSHIP_LABELS} from '@alexandria/common/link-relationship-labels'
import {linkRelationshipSchema} from '@alexandria/common/link-relationship-schema'
import type {Link} from '@alexandria/common/link-schema'
import type {LinkGroup} from '../models/link-group'

@Pipe({name: 'groupLinksByRelationship'})
export class GroupLinksByRelationshipPipe implements PipeTransform {
  transform(links: Link[]): LinkGroup[] {
    return linkRelationshipSchema.options
      .map((relationship) => ({
        relationship,
        label: LINK_RELATIONSHIP_LABELS[relationship],
        links: links.filter((link) => link.relationship === relationship)
      }))
      .filter(({links: grouped}) => grouped.length > 0)
  }
}
