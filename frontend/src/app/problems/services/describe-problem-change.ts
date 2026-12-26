import type {Problem} from '@alexandria/common/problem-schema'

/**
 * What someone else changed on a Problem since it was opened. Who it was isn't
 * known: a Problem keeps no history.
 */
export function describeProblemChange(
  shown: Problem,
  changed: Problem
): string {
  const renamed = changed.title !== shown.title
  const rewritten = changed.statement !== shown.statement
  if (renamed) {
    const rewriting = rewritten ? ' and its statement rewritten' : ''
    return `This Problem was renamed to “${changed.title}”${rewriting} while you had it open`
  }
  return rewritten
    ? 'The statement of this Problem was rewritten while you had it open'
    : 'This Problem changed while you had it open'
}
