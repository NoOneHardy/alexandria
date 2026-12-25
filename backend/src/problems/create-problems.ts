import {randomUUID} from 'node:crypto'
import type {Problem} from '@alexandria/common/problem-schema'
import {textMatchesSearch} from '@alexandria/common/text-matches-search'
import BetterSqlite3 from 'better-sqlite3'
import {and, asc, eq, sql} from 'drizzle-orm'
import type {Database} from '../db/models/database.ts'
import {findTitleHolder} from '../shared/find-title-holder.ts'
import {isAnyOf} from '../shared/is-any-of.ts'
import {ProblemNotFoundError} from './errors/problem-not-found.error.ts'
import {ProblemStillLinkedError} from './errors/problem-still-linked.error.ts'
import {ProblemTitleTakenError} from './errors/problem-title-taken.error.ts'
import {ProblemVersionConflictError} from './errors/problem-version-conflict.error.ts'
import type {Problems} from './models/problems.ts'
import {problems as problemsTable} from './tables/problems.table.ts'

const alphabetically = asc(sql`${problemsTable.title} collate nocase`)

const problemColumns = {
  id: problemsTable.id,
  title: problemsTable.title,
  statement: problemsTable.statement,
  version: problemsTable.version
}

export function createProblems(db: Database): Problems {
  function getMany(problemIds: string[]): Problem[] {
    if (problemIds.length === 0) return []
    const foundProblems = db
      .select(problemColumns)
      .from(problemsTable)
      .where(isAnyOf(problemsTable.id, problemIds))
      .orderBy(alphabetically)
      .all()
    const foundIds = new Set(foundProblems.map(({id}) => id))
    const missingIds = problemIds.filter((id) => !foundIds.has(id))
    if (missingIds.length > 0) throw new ProblemNotFoundError(missingIds)
    return foundProblems
  }

  function get(problemId: string): Problem {
    const [problem] = getMany([problemId])
    if (problem === undefined) throw new ProblemNotFoundError([problemId])
    return problem
  }

  function update(
    problemId: string,
    version: number,
    change: Partial<Pick<Problem, 'title' | 'statement'>>
  ): Problem {
    const [updated] = db
      .update(problemsTable)
      .set({...change, version: version + 1})
      .where(
        and(eq(problemsTable.id, problemId), eq(problemsTable.version, version))
      )
      .returning(problemColumns)
      .all()
    if (updated !== undefined) return updated
    get(problemId)
    throw new ProblemVersionConflictError()
  }

  function refuseTakenTitle(title: string, problemId: string): void {
    const holderId = findTitleHolder(db, problemsTable, title, problemId)
    if (holderId !== undefined) {
      throw new ProblemTitleTakenError(title, holderId)
    }
  }

  return {
    create(input) {
      const problem: Problem = {
        id: randomUUID(),
        title: input.title,
        statement: input.statement,
        version: 1
      }
      db.transaction(() => {
        refuseTakenTitle(problem.title, problem.id)
        db.insert(problemsTable)
          .values({...problem, createdAt: new Date()})
          .run()
      })
      return problem
    },
    list({search}) {
      return db
        .select(problemColumns)
        .from(problemsTable)
        .orderBy(alphabetically)
        .all()
        .filter(({title, statement}) =>
          textMatchesSearch([title, statement], search)
        )
    },
    listDated() {
      return db
        .select({
          id: problemsTable.id,
          title: problemsTable.title,
          createdAt: problemsTable.createdAt
        })
        .from(problemsTable)
        .all()
    },
    get,
    getMany,
    rewrite(problemId, {statement, version}) {
      return db.transaction(() => update(problemId, version, {statement}))
    },
    rename(problemId, {title, version}) {
      return db.transaction(() => {
        if (get(problemId).version !== version) {
          throw new ProblemVersionConflictError()
        }
        refuseTakenTitle(title, problemId)
        return update(problemId, version, {title})
      })
    },
    delete(problemId) {
      db.transaction(() => {
        get(problemId)
        try {
          db.delete(problemsTable).where(eq(problemsTable.id, problemId)).run()
        } catch (error) {
          // The ideas feature's links reference the Problem by foreign key, so
          // the database refuses to delete a Problem an Idea is linked to.
          if (isForeignKeyViolation(error)) throw new ProblemStillLinkedError()
          throw error
        }
      })
    }
  }
}

function isForeignKeyViolation(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  if (
    error instanceof BetterSqlite3.SqliteError &&
    error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY'
  ) {
    return true
  }
  return isForeignKeyViolation(error.cause)
}
