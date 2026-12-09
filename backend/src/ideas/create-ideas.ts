import {randomUUID} from 'node:crypto'
import type {Contribution} from '@alexandria/common/contribution-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {eq} from 'drizzle-orm'
import type {Database} from '../db/models/database.ts'
import type {Ideas} from './models/ideas.ts'
import {contributions as contributionsTable} from './tables/contributions.table.ts'
import {ideas as ideasTable} from './tables/ideas.table.ts'

type ContributionDraft = Pick<Contribution, 'kind' | 'body'>

export function createIdeas(db: Database): Ideas {
  function findIdeaContributions(ideaId: string): Contribution[] {
    return db
      .select({
        kind: contributionsTable.kind,
        body: contributionsTable.body,
        accountId: contributionsTable.accountId,
        agentClientId: contributionsTable.agentClientId
      })
      .from(contributionsTable)
      .where(eq(contributionsTable.ideaId, ideaId))
      .all()
  }

  function attachContributions(idea: Omit<Idea, 'contributions'>): Idea {
    return {...idea, contributions: findIdeaContributions(idea.id)}
  }

  return {
    capture(actor, input) {
      const idea: Omit<Idea, 'contributions'> = {
        id: randomUUID(),
        coreStatement: input.coreStatement,
        ideaType: input.ideaType,
        stage: input.ideaType === 'other' ? null : 'spark',
        version: 1
      }
      const drafts: ContributionDraft[] = [
        {kind: 'captured', body: input.coreStatement},
        ...input.questions.map((body): ContributionDraft => ({
          kind: 'question',
          body
        })),
        ...input.assumptions.map((body): ContributionDraft => ({
          kind: 'assumption',
          body
        }))
      ]
      db.transaction((tx) => {
        tx.insert(ideasTable).values(idea).run()
        tx.insert(contributionsTable)
          .values(
            drafts.map((draft) => ({
              id: randomUUID(),
              ideaId: idea.id,
              accountId: actor.accountId,
              agentClientId: actor.agent?.clientId ?? null,
              ...draft
            }))
          )
          .run()
      })
      return attachContributions(idea)
    },
    list() {
      return db.select().from(ideasTable).all().map(attachContributions)
    }
  }
}
