import type {EncodedBuildingModels} from '@alexandria/common/encoded-building-models-schema'

export type BuildingModels = Record<keyof EncodedBuildingModels, Buffer>
