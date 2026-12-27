import {graduationLinkSchema} from '@alexandria/common/graduation-link-schema'
import {LinkHostPipe} from '../pipes/link-host.pipe'
import {completeGraduationLink} from './complete-graduation-link'

const linkHost = new LinkHostPipe()

/** The site a typed link leads to, or null while it is no link yet. */
export function findGraduationHost(typed: string): string | null {
  const link = completeGraduationLink(typed)
  return graduationLinkSchema.safeParse(link).success
    ? linkHost.transform(link)
    : null
}
