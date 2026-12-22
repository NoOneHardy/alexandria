import type {Building} from '@alexandria/common/building-schema'
import type {BuildParts} from '../models/build-parts'
import {VARIANT_BUILDERS} from './variant-builders'

export function chooseBuildingVariant({
  form,
  variationSeed
}: Pick<Building, 'form' | 'variationSeed'>): BuildParts {
  const builders = VARIANT_BUILDERS[form]
  const buildParts = builders[variationSeed % builders.length]
  if (buildParts === undefined) throw new Error(`No variant of a ${form}`)
  return buildParts
}
