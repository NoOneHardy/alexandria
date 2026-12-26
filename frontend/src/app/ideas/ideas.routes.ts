import {MAT_FORM_FIELD_DEFAULT_OPTIONS} from '@angular/material/form-field'
import type {Routes} from '@angular/router'
import {FormFieldDefaultsService} from '../shared/services/form-field-defaults.service'
import {IdeaDetailComponent} from './components/idea-detail/idea-detail.component'
import {IdeaListComponent} from './components/idea-list/idea-list.component'
import {MergeProposalComponent} from './components/merge-proposal/merge-proposal.component'
import {MergeIdeasComponent} from './components/merge-ideas/merge-ideas.component'
import {KEEPS_LIST_SCROLL_POSITION} from '../shared/services/keeps-list-scroll-position'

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
        data: {[KEEPS_LIST_SCROLL_POSITION]: true},
        title: 'Idea · Alexandria'
      },
      {
        path: 'merge-proposals/:proposalId',
        component: MergeProposalComponent,
        data: {[KEEPS_LIST_SCROLL_POSITION]: true},
        title: 'Merge Ideas · Alexandria'
      },
      {
        path: 'merge-proposals/:proposalId/by-hand',
        component: MergeIdeasComponent,
        data: {[KEEPS_LIST_SCROLL_POSITION]: true},
        title: 'Merge Ideas · Alexandria'
      },
      {
        path: ':ideaId/merge',
        component: MergeIdeasComponent,
        // It leads back to an Idea, and from there to the list.
        data: {[KEEPS_LIST_SCROLL_POSITION]: true},
        title: 'Merge Ideas · Alexandria'
      }
    ]
  }
]
