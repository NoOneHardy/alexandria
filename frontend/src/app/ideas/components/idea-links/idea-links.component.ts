import {
  Component,
  computed,
  type ElementRef,
  input,
  output,
  signal,
  viewChild
} from '@angular/core'
import {form, FormField, FormRoot} from '@angular/forms/signals'
import {MatButton} from '@angular/material/button'
import {MatError, MatFormField, MatLabel} from '@angular/material/form-field'
import {MatOption, MatSelect} from '@angular/material/select'
import {RouterLink} from '@angular/router'
import type {AddLink} from '@alexandria/common/add-link-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {LINK_RELATIONSHIP_LABELS} from '@alexandria/common/link-relationship-labels'
import {
  type LinkRelationship,
  linkRelationshipSchema
} from '@alexandria/common/link-relationship-schema'
import type {Link} from '@alexandria/common/link-schema'
import {linkTypeSchema} from '@alexandria/common/link-type-schema'
import type {LinkDraft} from '../../models/link-draft'
import {GroupLinksByRelationshipPipe} from '../../pipes/group-links-by-relationship.pipe'
import {validateLink} from '../../validation/validate-link'

const MERGE_RELATIONSHIPS: ReadonlySet<LinkRelationship> = new Set([
  linkRelationshipSchema.enum['merged-into'],
  linkRelationshipSchema.enum['merged-from']
])

const EMPTY_LINK_DRAFT: LinkDraft = {
  type: linkTypeSchema.enum['builds-on'],
  linkedIdeaId: null
}

@Component({
  selector: 'alx-idea-links',
  imports: [
    FormField,
    FormRoot,
    GroupLinksByRelationshipPipe,
    MatButton,
    MatError,
    MatFormField,
    MatLabel,
    MatOption,
    MatSelect,
    RouterLink
  ],
  templateUrl: './idea-links.component.html',
  styleUrl: './idea-links.component.scss'
})
export class IdeaLinksComponent {
  readonly links = input.required<Link[]>()
  readonly linkableIdeas = input.required<Pick<Idea, 'id' | 'title'>[] | null>()
  readonly mergedOriginalIds = input.required<ReadonlySet<string>>()
  readonly readOnly = input.required<boolean>()
  readonly addLink =
    input.required<
      (link: Pick<AddLink, 'type' | 'linkedIdeaId'>) => Promise<boolean>
    >()
  readonly removed = output<string>()
  protected readonly mergeRelationships = MERGE_RELATIONSHIPS
  protected readonly types = linkTypeSchema.options
  protected readonly relationshipLabels = LINK_RELATIONSHIP_LABELS
  protected readonly hasConflict = computed(() =>
    this.links().some(
      ({relationship}) =>
        relationship === linkRelationshipSchema.enum['conflicts-with']
    )
  )
  private readonly heading =
    viewChild.required<ElementRef<HTMLHeadingElement>>('heading')
  protected readonly linkForm = form(
    signal(EMPTY_LINK_DRAFT),
    (link) => {
      validateLink(link, {
        readLinks: this.links,
        readLinkableIdeas: this.linkableIdeas
      })
    },
    {
      submission: {
        action: async (link) => {
          const {type, linkedIdeaId} = link().value()
          if (linkedIdeaId === null) return
          if (await this.addLink()({type, linkedIdeaId})) {
            link().reset(EMPTY_LINK_DRAFT)
          }
        }
      }
    }
  )

  // The Remove button leaves with its Link, so focus needs a place that stays.
  focusHeading(): void {
    this.heading().nativeElement.focus()
  }
}
