import type {Idea} from '@alexandria/common/idea-schema'
import type {Message} from '../../shared/models/message'

/**
 * Says what became of the merged Ideas, with the way to the new one for whoever
 * is on another page. `newIdea` is null when it could not be read.
 */
export function buildMergedMessage(
  text: string,
  newIdea: Pick<Idea, 'id'> | null,
  open: (ideaId: string) => void
): Message {
  return newIdea === null
    ? {text}
    : {
        text,
        actions: [
          {
            label: 'Open it',
            run: () => {
              open(newIdea.id)
            }
          }
        ]
      }
}
