export interface BuildingShape {
  part:
    | 'wall'
    | 'roof'
    | 'trim'
    | 'window'
    | 'door'
    | 'line'
    | 'foliage'
    | 'trunk'
    | 'board'
    | 'ground'
  path: string
}
