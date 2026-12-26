import type {StreetIdea} from '@alexandria/common/street-idea-schema'

export function buildStreetIdea(
  idea: Partial<StreetIdea> & Pick<StreetIdea, 'id'>
): StreetIdea {
  return {
    title: `Idea ${idea.id}`,
    ideaType: 'software',
    stage: 'spark',
    shelvedFrom: null,
    scale: null,
    mergedIntoTitle: null,
    problems: [],
    ...idea
  }
}
