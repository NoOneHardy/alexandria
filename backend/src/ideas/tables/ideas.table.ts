import type {IdeaType} from '@alexandria/common/idea-type-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import type {LifecycleStage} from '@alexandria/common/lifecycle-stage-schema'
import type {Scale} from '@alexandria/common/scale-schema'
import {integer, sqliteTable, text} from 'drizzle-orm/sqlite-core'

export const ideas = sqliteTable('ideas', {
  id: text('id').primaryKey(),
  coreStatement: text('core_statement').notNull(),
  ideaType: text('idea_type').$type<IdeaType>().notNull(),
  stage: text('stage').$type<Idea['stage']>(),
  shelvedFrom: text('shelved_from').$type<LifecycleStage>(),
  scale: text('scale').$type<Scale>(),
  firstStep: text('first_step'),
  version: integer('version').notNull()
})
