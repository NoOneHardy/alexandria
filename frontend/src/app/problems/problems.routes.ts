import {MAT_FORM_FIELD_DEFAULT_OPTIONS} from '@angular/material/form-field'
import type {Routes} from '@angular/router'
import {FormFieldDefaultsService} from '../shared/services/form-field-defaults.service'
import {ProblemDetailComponent} from './components/problem-detail/problem-detail.component'
import {ProblemListComponent} from './components/problem-list/problem-list.component'

export const problemsRoutes: Routes = [
  {
    path: '',
    providers: [
      {
        provide: MAT_FORM_FIELD_DEFAULT_OPTIONS,
        useExisting: FormFieldDefaultsService
      }
    ],
    children: [
      {
        path: '',
        component: ProblemListComponent,
        title: 'Problems · Alexandria'
      },
      {
        path: ':problemId',
        component: ProblemDetailComponent,
        title: 'Problem · Alexandria'
      }
    ]
  }
]
