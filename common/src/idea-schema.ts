import * as z from 'zod'
import {agentHandOffBriefSchema} from './agent-hand-off-brief-schema.ts'
import {assumptionSchema} from './assumption-schema.ts'
import {contributionSchema} from './contribution-schema.ts'
import {coreStatementSchema} from './core-statement-schema.ts'
import {firstStepSchema} from './first-step-schema.ts'
import {graduationLinkSchema} from './graduation-link-schema.ts'
import {ideaTypeSchema} from './idea-type-schema.ts'
import {ideaStageSchema} from './idea-stage-schema.ts'
import {lifecycleStageSchema} from './lifecycle-stage-schema.ts'
import {linkSchema} from './link-schema.ts'
import {problemSchema} from './problem-schema.ts'
import {questionSchema} from './question-schema.ts'
import {scaleSchema} from './scale-schema.ts'
import {stageRequirementSchema} from './stage-requirement-schema.ts'
import {titleSchema} from './title-schema.ts'

export const ideaSchema = z.object({
  id: z.string(),
  title: titleSchema,
  coreStatement: coreStatementSchema,
  ideaType: ideaTypeSchema,
  stage: ideaStageSchema.nullable(),
  shelvedFrom: lifecycleStageSchema.nullable(),
  scale: scaleSchema.nullable(),
  firstStep: firstStepSchema.nullable(),
  graduationLink: graduationLinkSchema.nullable(),
  handOffBrief: z.string().nullable(),
  agentHandOffBrief: agentHandOffBriefSchema.nullable(),
  mergedIntoTitle: titleSchema.nullable(),
  missingRequirements: z.array(stageRequirementSchema),
  version: z.number().int(),
  problems: z.array(
    problemSchema.pick({id: true, title: true, statement: true})
  ),
  questions: z.array(questionSchema),
  assumptions: z.array(assumptionSchema),
  links: z.array(linkSchema),
  contributions: z.array(contributionSchema)
})

export type Idea = z.infer<typeof ideaSchema>
