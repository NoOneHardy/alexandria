// Without a buffer view, so that the vertices take no room in the file.
export function buildPositionAccessor(count: number): Record<string, unknown> {
  return {
    componentType: 5126,
    count,
    type: 'VEC3',
    min: [0, 0, 0],
    max: [0, 0, 0]
  }
}
