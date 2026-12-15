import type {Building} from '@alexandria/common/building-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import type {VillagePlan} from '@alexandria/common/village-plan-schema'
import type {VillagePosition} from '@alexandria/common/village-position-schema'
import {BRICKYARD_COLUMNS} from './brickyard-columns.ts'
import {chooseBuildingForm} from './choose-building-form.ts'
import {PLOT_SPACING} from './plot-spacing.ts'
import type {VillagePlot} from './tables/village-plots.table.ts'

export function planVillage(
  collection: Pick<
    Idea,
    'id' | 'ideaType' | 'stage' | 'shelvedFrom' | 'scale'
  >[],
  existingPlots: VillagePlot[]
): {plan: VillagePlan; newcomerPlots: VillagePlot[]} {
  const slotsByIdea = new Map(
    existingPlots.map(({ideaId, slot}) => [ideaId, slot])
  )
  const takenSlots = new Set(slotsByIdea.values())
  const newcomerPlots: VillagePlot[] = []
  let freeSlot = 0
  const buildings = collection.map((idea): Building => {
    const {id} = idea
    let slot = slotsByIdea.get(id)
    if (slot === undefined) {
      while (takenSlots.has(freeSlot)) freeSlot += 1
      slot = freeSlot
      takenSlots.add(slot)
      newcomerPlots.push({ideaId: id, slot})
    }
    return {
      ideaId: id,
      form: chooseBuildingForm(idea),
      colourKey: idea.ideaType,
      position: placeInBrickyard(slot),
      homeProblemId: null
    }
  })
  return {
    plan: {neighbourhoods: [], buildings, scenery: [], paths: []},
    newcomerPlots
  }
}

function placeInBrickyard(slot: number): VillagePosition {
  return {
    x: (slot % BRICKYARD_COLUMNS) * PLOT_SPACING,
    z: Math.floor(slot / BRICKYARD_COLUMNS) * PLOT_SPACING
  }
}
