import {inArray} from 'drizzle-orm'
import type {Database} from '../db/models/database.ts'
import type {Ideas} from '../ideas/index.ts'
import type {Problems} from '../problems/index.ts'
import type {Village} from './models/village.ts'
import {planVillage} from './plan-village.ts'
import {villageNeighbourhoods} from './tables/village-neighbourhoods.table.ts'
import {villagePlots} from './tables/village-plots.table.ts'

export function createVillage(
  db: Database,
  ideas: Ideas,
  problems: Problems
): Village {
  return {
    plan() {
      return db.transaction(() => {
        const {plan, departedIdeaIds, newcomerPlots, newcomerNeighbourhoods} =
          planVillage({
            collection: ideas.list(),
            problemLinks: ideas.listProblemLinks(),
            problems: problems.listDated(),
            plots: db.select().from(villagePlots).all(),
            neighbourhoods: db.select().from(villageNeighbourhoods).all()
          })
        if (departedIdeaIds.length > 0) {
          db.delete(villagePlots)
            .where(inArray(villagePlots.ideaId, departedIdeaIds))
            .run()
        }
        if (newcomerNeighbourhoods.length > 0) {
          db.insert(villageNeighbourhoods).values(newcomerNeighbourhoods).run()
        }
        if (newcomerPlots.length > 0) {
          db.insert(villagePlots).values(newcomerPlots).run()
        }
        return plan
      })
    }
  }
}
