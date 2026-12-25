# Migrations over existing rows

Read this when a generated migration touches a table that may already hold rows. The worked example is `backend/drizzle/0010_idea_titles.sql` with its spec `backend/src/db/idea-titles-migration.spec.ts`.

## A new NOT NULL column

If the existing rows have no true value for the column, make it nullable and leave them null rather than invent a backfill: `0012_contribution_authors_and_times.sql` adds `created_at` that way, because earlier Contributions kept no time. A nullable column is a plain `ALTER TABLE … ADD`.

When the spec names a stand-in value, backfill the nullable column from it and leave null only the rows without one. The SQL comment says what the stand-in approximates and why the true value can't be recovered: `0014_problem_and_link_times.sql` dates existing links by their Idea's creation time.

For a column every row has a true value for, `db:generate` writes `ALTER TABLE … ADD <column> … NOT NULL` without a default, which SQLite refuses on a table with rows. Keep the generated snapshot and journal, and rewrite the SQL into a table rebuild:

1. `CREATE TABLE __new_<table>` with the full new shape.
2. `INSERT INTO __new_<table> (…) SELECT …, <backfill expression>, … FROM <table>`.
3. `DROP TABLE <table>`, then `ALTER TABLE __new_<table> RENAME TO <table>`.
4. Recreate the table's indexes.

The rebuild drops a table other tables reference. `openDatabase` turns foreign keys off before migrating, so the drop does not cascade; keep it that way.

## Testing it

A migration that rewrites existing rows gets a spec in `backend/src/db/`:

1. `const databaseFile = migrateDatabaseFileInHooks('<previous tag>')` from `backend/src/db/testing/migrate-database-file-in-hooks.ts` gives every test a database file with the schema as it was before the migration.
2. Insert rows into that schema with plain SQL through `databaseFile.query`, including rows in tables that reference the rebuilt one.
3. `openDatabase(databaseFile.databasePath)` applies the rest.
4. Assert the backfill, that every other column and every referencing row survived, and that an empty database migrates too.
