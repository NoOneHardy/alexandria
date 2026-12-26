import type {Provider} from '@angular/core'
import {FormsService} from '../../shared/services/forms.service'
import {IdeaFormsService} from './idea-forms.service'

/** The forms of the Idea shown, also for the shared parts that know only `FormsService`. */
export const ideaFormsProviders: Provider[] = [
  IdeaFormsService,
  {provide: FormsService, useExisting: IdeaFormsService}
]
