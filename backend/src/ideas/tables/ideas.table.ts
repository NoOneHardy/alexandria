import type {IdeaType} from '@alexandria/common/idea-type-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import type {LifecycleStage} from '@alexandria/common/lifecycle-stage-schema'
import type {Scale} from '@alexandria/common/scale-schema'
import {sql} from 'drizzle-orm'
import {integer, sqliteTable, text, uniqueIndex} from 'drizzle-orm/sqlite-core'

export const ideas = sqliteTable(
  'ideas',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    coreStatement: text('core_statement').notNull(),
    ideaType: text('idea_type').$type<IdeaType>().notNull(),
    stage: text('stage').$type<Idea['stage']>(),
    shelvedFrom: text('shelved_from').$type<LifecycleStage>(),
    scale: text('scale').$type<Scale>(),
    firstStep: text('first_step'),
    graduationLink: text('graduation_link'),
    handOffBrief: text('hand_off_brief'),
    agentHandOffBrief: text('agent_hand_off_brief'),
    agentHandOffBriefAgentName: text('agent_hand_off_brief_agent_name'),
    // Kept here rather than read from the Merged Into Link, which goes when the
    // new Idea is deleted while this one stays frozen.
    mergedIntoTitle: text('merged_into_title'),
    version: integer('version').notNull()
  },
  (table) => [
    uniqueIndex('ideas_title_unique').on(sql`fold_title(${table.title})`)
  ]
)
