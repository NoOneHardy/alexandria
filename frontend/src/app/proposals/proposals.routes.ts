import type {Routes} from '@angular/router'
import {OpenProposalsComponent} from './components/open-proposals/open-proposals.component'

export const proposalsRoutes: Routes = [
  {
    path: '',
    component: OpenProposalsComponent,
    title: 'Proposals · Alexandria'
  }
]
