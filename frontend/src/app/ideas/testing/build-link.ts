import type {Link} from '@alexandria/common/link-schema'

export function buildLink(
  link: Partial<Link> & Pick<Link, 'id' | 'relationship'>
): Link {
  return {
    linkedIdea: {
      id: `linked-by-${link.id}`,
      title: `Idea linked by ${link.id}`
    },
    ...link
  }
}
