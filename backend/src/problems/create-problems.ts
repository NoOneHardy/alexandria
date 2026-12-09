import {randomUUID} from 'node:crypto'
import type {Problem} from '@alexandria/common/problem-schema'
import BetterSqlite3 from 'better-sqlite3'
import {and, asc, eq, inArray, sql} from 'drizzle-orm'
import type {Database} from '../db/models/database.ts'
import {ProblemNotFoundError} from './errors/problem-not-found.error.ts'
import {ProblemStillLinkedError} from './errors/problem-still-linked.error.ts'
import {ProblemVersionConflictError} from './errors/problem-version-conflict.error.ts'
import type {Problems} from './models/problems.ts'
import {problems as problemsTable} from './tables/problems.table.ts'

const alphabetically = asc(sql`${problemsTable.statement} collate nocase`)

export function createProblems(db: Database): Problems {
  function getMany(problemIds: string[]): Problem[] {
    if (problemIds.length === 0) return []
    const foundProblems = db
      .select()
      .from(problemsTable)
      .where(inArray(problemsTable.id, problemIds))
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

  return {
    create(input) {
      const problem: Problem = {
        id: randomUUID(),
        statement: input.statement,
        version: 1
      }
      db.insert(problemsTable).values(problem).run()
      return problem
    },
    list({search}) {
      return db
        .select()
        .from(problemsTable)
        .where(
          search === undefined || search === ''
            ? undefined
            : sql`instr(lower(${problemsTable.statement}), lower(${search})) > 0`
        )
        .orderBy(alphabetically)
        .all()
    },
    get,
    getMany,
    rewrite(problemId, {statement, version}) {
      return db.transaction(() => {
        const [rewritten] = db
          .update(problemsTable)
          .set({statement, version: version + 1})
          .where(
            and(
              eq(problemsTable.id, problemId),
              eq(problemsTable.version, version)
            )
          )
          .returning()
          .all()
        if (rewritten !== undefined) return rewritten
        get(problemId)
        throw new ProblemVersionConflictError()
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
