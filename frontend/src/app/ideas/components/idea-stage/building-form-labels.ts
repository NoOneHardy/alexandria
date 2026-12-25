import type {BuildingForm} from '@alexandria/common/building-form-schema'

// An Other-type Idea stands as scenery, which has no name of its own.
export const BUILDING_FORM_LABELS: Record<BuildingForm, string | null> = {
  brick: 'Brick',
  'construction-site': 'Construction Site',
  hut: 'hut',
  house: 'house',
  mansion: 'mansion',
  supermarket: 'supermarket',
  skyscraper: 'skyscraper',
  'tower-complex': 'tower complex',
  scenery: null
}
