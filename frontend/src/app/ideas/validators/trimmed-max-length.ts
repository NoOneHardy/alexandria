import type {
  AbstractControl,
  ValidationErrors,
  ValidatorFn
} from '@angular/forms'

// Text is trimmed before it is saved, so only the trimmed length counts.
export function trimmedMaxLength(max: number): ValidatorFn {
  return (control: AbstractControl<string>): ValidationErrors | null =>
    control.value.trim().length > max
      ? {
          maxlength: {
            requiredLength: max,
            actualLength: control.value.trim().length
          }
        }
      : null
}
