// A site as people type it, such as "github.com/example", also with a port. An
// "@" would make it an email address.
const SITE_WITHOUT_PROTOCOL =
  /^[^\s/?#@:]+\.\p{Letter}{2,}(?::\d+)?(?:[/?#]\S*)?$/u

/** The link as it will be saved: trimmed, and with "https://" where that is missing. */
export function completeGraduationLink(typed: string): string {
  const link = typed.trim()
  return SITE_WITHOUT_PROTOCOL.test(link) ? `https://${link}` : link
}
