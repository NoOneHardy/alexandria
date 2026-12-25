import type {Idea} from '@alexandria/common/idea-schema'

export function buildIdea(idea: Partial<Idea> & Pick<Idea, 'id'>): Idea {
  return {
    title: `Idea ${idea.id}`,
    coreStatement: `What Idea ${idea.id} is`,
    ideaType: 'software',
    stage: 'spark',
    shelvedFrom: null,
    scale: null,
    firstStep: null,
    graduationLink: null,
    handOffBrief: null,
    agentHandOffBrief: null,
    mergedIntoTitle: null,
    missingRequirements: [],
    version: 1,
    problems: [],
    questions: [],
    assumptions: [],
    links: [],
    contributions: [],
    ...idea
  }
}
