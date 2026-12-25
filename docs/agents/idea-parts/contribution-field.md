# A field on every Contribution

A field every Contribution carries, like its time and agent name (#65), goes in `common/src/contribution-schema.ts`, `backend/src/ideas/tables/contributions.table.ts` with a migration, and `recordContributions` and `readContributionsByIdea` in `backend/src/ideas/create-ideas.ts`. The specs that compare whole Contributions take a default for it from `build-contribution.ts` in `backend/src/ideas/testing/` and `frontend/src/app/shared/testing/`; the fixtures in `frontend/src/app/shared/services/ideas.service.spec.ts` spell it out.
