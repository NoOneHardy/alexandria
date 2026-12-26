import {computed, Injectable, signal} from '@angular/core'
import type {CaptureIdeaDraft} from '@alexandria/common/capture-idea-draft-schema'
import type {ChosenProblem} from '@alexandria/common/chosen-problem-schema'
import type {CreateProblem} from '@alexandria/common/create-problem-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import type {LinkType} from '@alexandria/common/link-type-schema'
import type {Problem} from '@alexandria/common/problem-schema'

const EMPTY_DRAFT: CaptureIdeaDraft = {
  title: '',
  coreStatement: '',
  ideaType: null,
  scale: null,
  problems: [],
  links: [],
  questions: [],
  assumptions: []
}

/**
 * What one capture form holds, for the form and for what opens over it. Each
 * form provides its own.
 */
@Injectable()
export class CaptureDraftService {
  readonly draft = signal(EMPTY_DRAFT)
  readonly links = computed(() => this.draft().links)
  readonly problems = computed(() => this.draft().problems)
  /** Those that are saved together with the Idea. */
  readonly newProblems = computed(() =>
    this.problems().filter(({status}) => status === 'new')
  )

  findLinkType(ideaId: string): LinkType | null {
    return (
      this.links().find(({linkedIdea}) => linkedIdea.id === ideaId)?.type ??
      null
    )
  }

  /**
   * An Idea has one kind of Link to the new one at most: another kind takes
   * its place, and the same kind again removes it.
   */
  toggleLink({id, title}: Pick<Idea, 'id' | 'title'>, type: LinkType): void {
    const removes = this.findLinkType(id) === type
    this.removeLink(id)
    if (removes) return
    this.draft.update((draft) => ({
      ...draft,
      links: [...draft.links, {type, linkedIdea: {id, title}}]
    }))
  }

  linkProblem({id, title, statement}: Omit<Problem, 'version'>): void {
    if (this.problems().some((problem) => problem.id === id)) return
    this.setProblems([
      ...this.problems(),
      {id, title, statement, status: 'existing'}
    ])
  }

  unlinkProblem(problemId: string): void {
    this.setProblems(this.problems().filter(({id}) => id !== problemId))
  }

  /** Lists a new Problem, in the place of the one it was before, if any. */
  keepNewProblem(
    {title, statement}: CreateProblem,
    changedId: string | null
  ): void {
    const problem: ChosenProblem = {
      id: changedId ?? createPlaceId(),
      title,
      statement,
      status: 'new'
    }
    this.setProblems(
      changedId === null
        ? [...this.problems(), problem]
        : this.problems().map((other) =>
            other.id === changedId ? problem : other
          )
    )
  }

  /** From now on the Idea is linked to what a new Problem was saved as. */
  replaceWithAdded(placeId: string, {id, title, statement}: Problem): void {
    this.setProblems(
      this.problems()
        // After a lost answer it may have been found and chosen as well.
        .filter((problem) => problem.id !== id)
        .map((problem) =>
          problem.id === placeId
            ? {id, title, statement, status: 'added'}
            : problem
        )
    )
  }

  private setProblems(problems: ChosenProblem[]): void {
    this.draft.update((draft) => ({...draft, problems}))
  }

  removeLink(ideaId: string): void {
    this.draft.update((draft) => ({
      ...draft,
      links: draft.links.filter(({linkedIdea}) => linkedIdea.id !== ideaId)
    }))
  }
}

// Never the same twice, also after logging in again.
function createPlaceId(): string {
  return `new-${Math.random().toString(36).slice(2)}`
}
