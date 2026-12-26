import type {Idea} from '@alexandria/common/idea-schema'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'
import {IdeaBuildingPipe} from '../../shared/pipes/idea-building.pipe'
import type {GrowthStep} from '../models/growth-step'
import {LinkHostPipe} from '../pipes/link-host.pipe'

const ideaBuilding = new IdeaBuildingPipe()
const linkHost = new LinkHostPipe()

/** The stage an Idea is in, with its Building. */
export function buildCurrentStep(idea: Idea): GrowthStep {
  const {form, state, label} = ideaBuilding.transform(idea)
  return {
    stage: idea.stage === null ? 'Other' : STAGE_LABELS[idea.stage],
    forms: [form],
    state,
    label,
    ...(idea.graduationLink === null
      ? {}
      : {address: linkHost.transform(idea.graduationLink)})
  }
}
