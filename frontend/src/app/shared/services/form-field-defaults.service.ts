import {Injectable} from '@angular/core'
import type {MatFormFieldDefaultOptions} from '@angular/material/form-field'

@Injectable({providedIn: 'root'})
export class FormFieldDefaultsService implements MatFormFieldDefaultOptions {
  readonly appearance = 'outline'
}
