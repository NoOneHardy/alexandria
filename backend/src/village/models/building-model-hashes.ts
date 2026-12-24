import type {EncodedBuildingModels} from '@alexandria/common/encoded-building-models-schema'

export type BuildingModelHashes = Record<keyof EncodedBuildingModels, string>
