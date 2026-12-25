import {MAT_FORM_FIELD_DEFAULT_OPTIONS} from '@angular/material/form-field'
import type {Routes} from '@angular/router'
import {FormFieldDefaultsService} from '../shared/services/form-field-defaults.service'
import {CaptureIdeaComponent} from './components/capture-idea/capture-idea.component'

export const captureRoutes: Routes = [
  {
    path: '',
    component: CaptureIdeaComponent,
    providers: [
      {
        provide: MAT_FORM_FIELD_DEFAULT_OPTIONS,
        useExisting: FormFieldDefaultsService
      }
    ]
  }
]
