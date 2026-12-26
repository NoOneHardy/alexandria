import type {FieldTree} from '@angular/forms/signals'
import type {Idea} from '@alexandria/common/idea-schema'
import type {MessageService} from '../../shared/services/message.service'

/** Puts the Core Statement of an Idea into the field and offers to bring back a text it replaced. */
export function takeOverCoreStatement(
  coreStatementField: FieldTree<string>,
  {title, coreStatement}: Idea,
  messages: MessageService
): void {
  const field = coreStatementField()
  const before = field.value()
  field.value.set(coreStatement)
  if (before.trim() === '' || before === coreStatement) {
    messages.show({text: `Core Statement of “${title}” taken over`})
    return
  }
  messages.show({
    text: 'Core Statement replaced',
    undo: {
      run: () => {
        field.value.set(before)
        return Promise.resolve(true)
      },
      undoneText: 'Your text is back'
    }
  })
}
