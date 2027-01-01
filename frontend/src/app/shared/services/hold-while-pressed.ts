import {inject, linkedSignal, type Signal} from '@angular/core'
import {PressService} from './press.service'

/**
 * Follows a value, but keeps the last one while a press is held. For what a
 * press changes above a button by leaving a field, such as the field's error: it
 * would move the button away from under the pointer, and the press would be
 * lost. Called in an injection context.
 */
export function holdWhilePressed<T>(readValue: () => T): Signal<T> {
  const press = inject(PressService)
  return linkedSignal<{held: boolean; value: T}, T>({
    source: () => ({held: press.held(), value: readValue()}),
    computation: ({held, value}, shown) =>
      held && shown !== undefined ? shown.value : value
  }).asReadonly()
}
