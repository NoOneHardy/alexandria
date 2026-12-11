import type {Idea} from '@alexandria/common/idea-schema'

export const UNKNOWN_IDEA: Pick<Idea, 'id' | 'version'> = {
  id: 'no-such-idea',
  version: 1
}
