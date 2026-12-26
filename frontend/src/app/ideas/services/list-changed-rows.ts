import type {ContributionKind} from '@alexandria/common/contribution-kind-schema'
import type {Contribution} from '@alexandria/common/contribution-schema'
import type {IdeaRow} from '../../shared/models/idea-row'

// Names every kind, so that a new one can't be left out.
const ROW_BY_KIND: Record<ContributionKind, IdeaRow | null> = {
  captured: null,
  merged: null,
  'title-changed': null,
  'core-statement-rewritten': null,
  'core-statement-proposal-approved': null,
  'core-statement-proposal-rejected': null,
  'merge-proposal-approved': null,
  'merge-proposal-rejected': null,
  'type-changed': null,
  'question-added': 'questions',
  'question-edited': 'questions',
  'question-answered': 'questions',
  'question-reopened': 'questions',
  'blocking-changed': 'questions',
  'assumption-added': 'assumptions',
  'assumption-edited': 'assumptions',
  'assumption-state-changed': 'assumptions',
  'assumption-note-changed': 'assumptions',
  'problem-linked': 'problems',
  'problem-unlinked': 'problems',
  'link-added': 'links',
  'link-removed': 'links',
  'stage-changed': null,
  'scale-set': 'scale',
  'first-step-set': 'first-step',
  'first-step-cleared': 'first-step',
  graduated: null,
  'hand-off-brief-attached': null,
  'building-set-changed': null,
  note: 'notes'
}

/** The rows of an Idea's page that the Contributions changed. */
export function listChangedRows(
  contributions: readonly Pick<Contribution, 'kind'>[]
): ReadonlySet<IdeaRow> {
  return new Set(contributions.flatMap(({kind}) => ROW_BY_KIND[kind] ?? []))
}
