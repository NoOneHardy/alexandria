import {MAT_FORM_FIELD_DEFAULT_OPTIONS} from '@angular/material/form-field'
import type {Routes} from '@angular/router'
import {FormFieldDefaultsService} from '../shared/services/form-field-defaults.service'
import {OpenProposalsComponent} from './components/open-proposals/open-proposals.component'

export const proposalsRoutes: Routes = [
  {
    path: '',
    component: OpenProposalsComponent,
    title: 'Proposals · Alexandria',
    providers: [
      {
        provide: MAT_FORM_FIELD_DEFAULT_OPTIONS,
        useExisting: FormFieldDefaultsService
      }
    ]
  }
]
