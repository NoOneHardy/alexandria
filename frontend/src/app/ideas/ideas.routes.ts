import {MAT_FORM_FIELD_DEFAULT_OPTIONS} from '@angular/material/form-field'
import type {Routes} from '@angular/router'
import {FormFieldDefaultsService} from '../shared/services/form-field-defaults.service'
import {IdeaDetailComponent} from './components/idea-detail/idea-detail.component'
import {IdeaListComponent} from './components/idea-list/idea-list.component'

export const ideasRoutes: Routes = [
  {
    path: '',
    providers: [
      {
        provide: MAT_FORM_FIELD_DEFAULT_OPTIONS,
        useExisting: FormFieldDefaultsService
      }
    ],
    children: [
      {path: '', component: IdeaListComponent, title: 'Ideas · Alexandria'},
      {
        path: ':ideaId',
        component: IdeaDetailComponent,
        title: 'Idea · Alexandria'
      }
    ]
  }
]
