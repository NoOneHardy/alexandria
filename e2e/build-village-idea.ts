import type {Building} from '../common/src/building-schema.ts'
import type {Idea} from '../common/src/idea-schema.ts'

/** The Idea of an invented Building. It needs nothing unless told otherwise. */
export function buildVillageIdea(
  {ideaId, title, colourKey}: Building,
  idea: Partial<Idea> = {}
): Idea {
  return {
    id: ideaId,
    title,
    coreStatement: `What ${title} is`,
    ideaType: colourKey,
    stage: colourKey === 'other' ? null : 'spark',
    shelvedFrom: null,
    scale: null,
    firstStep: null,
    graduationLink: null,
    handOffBrief: null,
    agentHandOffBrief: null,
    mergedIntoTitle: null,
    missingRequirements: colourKey === 'other' ? [] : ['problem'],
    version: 1,
    problems: [],
    questions: [],
    assumptions: [],
    links: [],
    contributions: [],
    ...idea
  }
}
