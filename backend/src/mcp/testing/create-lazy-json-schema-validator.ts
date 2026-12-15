import type {
  JsonSchemaValidator,
  jsonSchemaValidator
} from '@modelcontextprotocol/client'
import {AjvJsonSchemaValidator} from '@modelcontextprotocol/client/validators/ajv'

// The client compiles every tool's output schema on its first tool call once
// it holds a tool list. Compiling one only when its tool answers saves the
// test a second or more.
export function createLazyJsonSchemaValidator(): jsonSchemaValidator {
  const ajv = new AjvJsonSchemaValidator()
  return {
    getValidator<T>(schema: Parameters<typeof ajv.getValidator>[0]) {
      let validate: JsonSchemaValidator<T> | undefined
      return (input: unknown) => {
        validate ??= ajv.getValidator<T>(schema)
        return validate(input)
      }
    }
  }
}
