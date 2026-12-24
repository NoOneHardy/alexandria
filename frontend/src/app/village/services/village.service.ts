import {HttpClient} from '@angular/common/http'
import {Injectable, inject} from '@angular/core'
import {
  type VillagePlan,
  villagePlanSchema
} from '@alexandria/common/village-plan-schema'
import {firstValueFrom} from 'rxjs'

@Injectable({providedIn: 'root'})
export class VillageService {
  private readonly http = inject(HttpClient)

  async readPlan(): Promise<VillagePlan> {
    return villagePlanSchema.parse(
      await firstValueFrom(this.http.get('/api/village'))
    )
  }

  /** The GLB file. */
  readModelFile(modelHash: string): Promise<ArrayBuffer> {
    return firstValueFrom(
      this.http.get(`/api/building-models/${modelHash}`, {
        responseType: 'arraybuffer'
      })
    )
  }
}
