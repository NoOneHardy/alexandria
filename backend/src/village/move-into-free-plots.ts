import {findFreeNumber} from './find-free-number.ts'

export function moveIntoFreePlots(
  slotsByIdea: ReadonlyMap<string, number>,
  mustClear: (slot: number) => boolean
): Map<string, number> {
  const settled = new Map(slotsByIdea)
  const taken = new Set(slotsByIdea.values())
  const moving = [...slotsByIdea]
    .filter(([, slot]) => mustClear(slot))
    .sort(([, a], [, b]) => a - b)
  for (const [ideaId] of moving) {
    const free = findFreeNumber((slot) => taken.has(slot) || mustClear(slot))
    settled.set(ideaId, free)
    taken.add(free)
  }
  return settled
}
