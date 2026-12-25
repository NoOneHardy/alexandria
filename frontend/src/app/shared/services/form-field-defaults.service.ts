import {Injectable} from '@angular/core'
import type {MatFormFieldDefaultOptions} from '@angular/material/form-field'

// Provided in the routes of each feature with fields: in `app.config.ts` it
// would pull Angular's forms code into the initial bundle.
@Injectable({providedIn: 'root'})
export class FormFieldDefaultsService implements MatFormFieldDefaultOptions {
  readonly appearance = 'outline'
}
