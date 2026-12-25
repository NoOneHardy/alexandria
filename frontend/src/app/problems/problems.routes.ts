import {MAT_FORM_FIELD_DEFAULT_OPTIONS} from '@angular/material/form-field'
import type {
  ActivatedRouteSnapshot,
  Routes,
  UrlMatchResult,
  UrlSegment
} from '@angular/router'
import {FormFieldDefaultsService} from '../shared/services/form-field-defaults.service'
import {ProblemListComponent} from './components/problem-list/problem-list.component'

// The list and an opened Problem are one route, so that the list keeps its
// search and group when a Problem is opened or left.
function matchListOrProblem(segments: UrlSegment[]): UrlMatchResult | null {
  const [problemId, ...others] = segments
  if (others.length > 0) return null
  return {
    consumed: segments,
    posParams: problemId === undefined ? {} : {problemId}
  }
}

function chooseTitle({paramMap}: ActivatedRouteSnapshot): string {
  return paramMap.has('problemId')
    ? 'Problem · Alexandria'
    : 'Problems · Alexandria'
}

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
        matcher: matchListOrProblem,
        component: ProblemListComponent,
        title: chooseTitle
      }
    ]
  }
]
