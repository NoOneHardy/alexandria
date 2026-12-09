import {Pipe, type PipeTransform} from '@angular/core'
import type {Idea} from '@alexandria/common/idea-schema'

@Pipe({name: 'hasRefutedAssumption'})
export class HasRefutedAssumptionPipe implements PipeTransform {
  transform({assumptions}: Pick<Idea, 'assumptions'>): boolean {
    return assumptions.some(({state}) => state === 'refuted')
  }
}
