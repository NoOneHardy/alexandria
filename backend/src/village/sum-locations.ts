export function sumLocations(locations: number[]): number {
  return locations.reduce((sum, location) => sum + location, 0)
}
