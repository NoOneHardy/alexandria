import {Pipe, type PipeTransform} from '@angular/core'
import {problemMatchesSearch} from '@alexandria/common/problem-matches-search'
import type {ProblemStreet} from '../../shared/models/problem-street'

@Pipe({name: 'searchProblemStreets'})
export class SearchProblemStreetsPipe implements PipeTransform {
  transform(streets: ProblemStreet[], search: string): ProblemStreet[] {
    return streets.filter(({problem}) => problemMatchesSearch(problem, search))
  }
}
