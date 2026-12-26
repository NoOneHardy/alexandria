import {HttpClient} from '@angular/common/http'
import {Injectable, inject} from '@angular/core'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import {isMergedOriginal} from '@alexandria/common/is-merged-original'
import {lifecycleStageSchema} from '@alexandria/common/lifecycle-stage-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {firstValueFrom} from 'rxjs'
import {listIdeaNeeds} from './list-idea-needs'
import {ProblemsService} from './problems.service'
import {ProposalsService} from './proposals.service'
import type {ProblemStreet} from '../models/problem-street'
import {
  type StreetIdea,
  streetIdeaSchema
} from '@alexandria/common/street-idea-schema'

// The furthest stage first. Ideas outside the Lifecycle have no stage, and
// Shelved ones come last, since nobody works on them.
const STAGES_FROM_FURTHEST: StreetIdea['stage'][] = [
  ...lifecycleStageSchema.options.toReversed(),
  null,
  ideaStageSchema.enum.shelved
]

@Injectable({providedIn: 'root'})
export class ProblemStreetsService {
  private readonly http = inject(HttpClient)
  private readonly problems = inject(ProblemsService)
  private readonly proposals = inject(ProposalsService)

  /** Every Problem with the Ideas that address it, ordered by Title. */
  async list(): Promise<ProblemStreet[]> {
    const [problems, ideas, openProposals] = await Promise.all([
      this.problems.list(),
      this.listIdeas(),
      this.listOpenProposals()
    ])
    return problems
      .map((problem) => {
        const linkedIdeas = ideas.filter((idea) =>
          idea.problems.some(({id}) => id === problem.id)
        )
        const ideasOnStreet = linkedIdeas.filter(
          (idea) => !isMergedOriginal(idea)
        )
        return {
          problem,
          ideas: ideasOnStreet.sort(compareByStageThenTitle),
          needs: listIdeaNeeds(ideasOnStreet, openProposals),
          mergedOriginals: linkedIdeas.filter(isMergedOriginal)
        }
      })
      .sort((street, other) => compareTitles(street.problem, other.problem))
  }

  // The streets work without them: their Ideas are then just not marked.
  private async listOpenProposals(): Promise<Proposal[]> {
    try {
      return await this.proposals.listOpen()
    } catch {
      return []
    }
  }

  private async listIdeas(): Promise<StreetIdea[]> {
    return streetIdeaSchema
      .array()
      .parse(await firstValueFrom(this.http.get('/api/ideas')))
  }
}

function compareByStageThenTitle(idea: StreetIdea, other: StreetIdea): number {
  return (
    STAGES_FROM_FURTHEST.indexOf(idea.stage) -
      STAGES_FROM_FURTHEST.indexOf(other.stage) || compareTitles(idea, other)
  )
}

function compareTitles(
  {title}: {title: string},
  other: {title: string}
): number {
  return title.localeCompare(other.title)
}
