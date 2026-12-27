import type {Page} from '@playwright/test'

interface VillageTestHook {
  locateVillageBuilding?: (ideaId: string) => {x: number; y: number} | null
}

/** Where a Building is on the screen, or null while it stands nowhere. */
export function locateVillageBuilding(
  page: Page,
  ideaId: string
): Promise<{x: number; y: number} | null> {
  return page.evaluate(
    (id) => (window as VillageTestHook).locateVillageBuilding?.(id) ?? null,
    ideaId
  )
}
