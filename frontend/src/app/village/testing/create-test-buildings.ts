import {Color} from 'three'
import {createBuildings} from '../scene/create-buildings'

export function createTestBuildings(
  options: Partial<Parameters<typeof createBuildings>[0]> = {}
): ReturnType<typeof createBuildings> {
  return createBuildings({
    readColour: () => new Color(),
    readModelFile: () => Promise.reject(new Error('No model file here')),
    onLateArrival: () => undefined,
    ...options
  })
}
