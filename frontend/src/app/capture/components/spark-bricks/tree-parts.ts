import type {BuildingShape} from '../../../shared/models/building-shape'

/** One part of a small tree for each required part of an Other Idea. */
export const TREE_PARTS: readonly BuildingShape[] = [
  {part: 'trunk', path: 'M56 90h8v20h-8z'},
  {part: 'foliage', path: 'M40 86a10 10 0 1 0 20 0a10 10 0 1 0 -20 0z'},
  {part: 'foliage', path: 'M56 83a12 12 0 1 0 24 0a12 12 0 1 0 -24 0z'}
]
