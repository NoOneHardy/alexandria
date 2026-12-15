import type {Database} from '../db/models/database.ts'
import type {Ideas} from '../ideas/index.ts'
import type {Village} from './models/village.ts'
import {planVillage} from './plan-village.ts'
import {villagePlots} from './tables/village-plots.table.ts'

export function createVillage(db: Database, ideas: Ideas): Village {
  return {
    plan() {
      return db.transaction(() => {
        const {plan, newcomerPlots} = planVillage(
          ideas.list(),
          db.select().from(villagePlots).all()
        )
        if (newcomerPlots.length > 0) {
          db.insert(villagePlots).values(newcomerPlots).run()
        }
        return plan
      })
    }
  }
}
