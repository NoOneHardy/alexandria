import {Injector, signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {form, type SchemaOrSchemaFn} from '@angular/forms/signals'

// Lists the messages of every error in the form, its fields' included.
export function listErrorMessages<TModel>(
  model: TModel,
  rules: SchemaOrSchemaFn<TModel>
): (string | undefined)[] {
  const field = form(signal(model), rules, {
    injector: TestBed.inject(Injector)
  })
  return field()
    .errorSummary()
    .map(({message}) => message)
}
