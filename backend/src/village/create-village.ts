import {inArray} from 'drizzle-orm'
import type {Database} from '../db/models/database.ts'
import type {Ideas} from '../ideas/index.ts'
import type {Problems} from '../problems/index.ts'
import type {BuildingSets} from './models/building-sets.ts'
import type {Village} from './models/village.ts'
import {planVillage} from './plan-village.ts'
import {villageNeighbourhoodCells} from './tables/village-neighbourhood-cells.table.ts'
import {villagePlots} from './tables/village-plots.table.ts'

export function createVillage(
  db: Database,
  ideas: Ideas,
  problems: Problems,
  buildingSets: Pick<BuildingSets, 'listModelHashes'>
): Village {
  return {
    plan() {
      return db.transaction(() => {
        const {plan, stalePlots, freshPlots, staleCells, freshCells} =
          planVillage({
            collection: ideas.list(),
            problemLinks: ideas.listProblemLinks(),
            problems: problems.listDated(),
            modelHashes: buildingSets.listModelHashes(),
            plots: db.select().from(villagePlots).all(),
            neighbourhoodCells: db
              .select()
              .from(villageNeighbourhoodCells)
              .all()
          })
        if (stalePlots.length > 0) {
          db.delete(villagePlots)
            .where(
              inArray(
                villagePlots.ideaId,
                stalePlots.map(({ideaId}) => ideaId)
              )
            )
            .run()
        }
        if (staleCells.length > 0) {
          db.delete(villageNeighbourhoodCells)
            .where(
              inArray(
                villageNeighbourhoodCells.location,
                staleCells.map(({location}) => location)
              )
            )
            .run()
        }
        if (freshCells.length > 0) {
          db.insert(villageNeighbourhoodCells).values(freshCells).run()
        }
        if (freshPlots.length > 0) {
          db.insert(villagePlots).values(freshPlots).run()
        }
        return plan
      })
    }
  }
}
