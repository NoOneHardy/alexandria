# Coding Standards

How code in this repo should be written. `/code-review` checks changes against this file.

Mechanical rules live only in tool config and are not repeated here: `tsconfig` (strictness), ESLint (type-checked rules, accessibility, import boundaries, banned APIs) and Prettier (formatting). If a tool can check a rule, it belongs in that tool's config, not in this file. This file holds the judgment rules no tool can check.

## Stack

- **Language**: TypeScript everywhere, on Node LTS.
- **Workspaces** (pnpm): `frontend/` (Angular), `backend/` (Fastify), `common/` (Zod contracts shared by both).
- **Persistence**: SQLite through Drizzle ORM on `better-sqlite3`, migrations with drizzle-kit.
- **UI**: Angular Material.
- **Tests**: Vitest everywhere, Playwright for end-to-end flows.
- **Deployment**: Docker Compose with a Caddy reverse proxy serving plain HTTP (HTTPS is left to the operator's own reverse proxy in front of it), the static frontend, and one backend process serving `/api` and `/mcp`. See [ADR-0001](docs/adr/0001-single-backend-process.md) and [ADR-0002](docs/adr/0002-backend-as-oauth-authorization-server.md).

## Contracts

- Zod schemas in `common/` are the single source of truth for every boundary: HTTP request and response bodies, MCP tool inputs and outputs, and the types the frontend consumes.
- Types at a boundary are inferred from their schema (`z.infer`), never written by hand beside it.

## Backend

- Code is organised into feature modules (`ideas/`, `auth/`, …). Each is a deep module: a small public interface in its `index.ts` hiding persistence and logic behind it.
- Fastify routes and MCP tools are thin adapters. They validate input with the contract, call a module's public interface, and map the result. They hold no business logic and never touch the database.
- Drizzle is used directly inside modules. There is no repository or data-access interface wrapped around it.
- Write functions and plain objects. Use classes only for error types.
- Modules throw typed domain errors (e.g. `IdeaNotFound`). Each adapter maps errors in exactly one place: RFC 9457 problem details for HTTP, an `isError` tool result for MCP. Unexpected errors are logged and returned as a generic 500 or tool error.
- Configuration is parsed once at startup with a Zod schema, and the process fails fast on invalid config. The rest of the code receives typed config and never reads the environment itself.
- Log through Fastify's pino logger, with structured fields rather than interpolated strings.

## Frontend

- Use modern Angular only:
  - standalone components, no NgModules
  - signals for state
  - zoneless change detection with `OnPush`
  - built-in control flow (`@if`, `@for`)
  - `inject()` instead of constructor injection
  - typed reactive forms
- Use RxJS only where the data really is a stream (HTTP, events). Expose state as signals.
- Aim for an app that works with a screen reader and with the keyboard alone. Prefer Angular Material and CDK components over hand-built ones so this comes for free. There is no formal accessibility standard to meet; the angular-eslint accessibility rules are the automated floor.

## Security

- Every OAuth flow, whether Alexandria is the client (login) or the authorization server (MCP), follows the OAuth 2.0 Security Best Current Practice ([RFC 9700](https://www.rfc-editor.org/rfc/rfc9700)):
  - `state` and PKCE verifiers are bound to the browser that started the flow and are single-use.
  - Redirect URIs match a registered value exactly.
  - Authorization codes and tokens are short-lived and stored only as hashes.

## Testing

- Test through public interfaces. Backend tests drive the HTTP routes and MCP tools against a real in-memory SQLite database.
- Every route and MCP tool has a test for its success response, not only for its failures.
- Never mock our own modules or the database. Fake only external systems (e.g. GitHub).
- Build backend features test-first. On the frontend, test first where the code holds real logic.
- Frontend unit tests cover class logic only (signals, computed state, services). Rendering, what the user sees and can do, is tested in the Playwright suite.
- Use Playwright for the key end-to-end flows and for the rendering behaviour the frontend unit tests leave out, not for every screen.
- There is no coverage threshold. A test exists to pin down behaviour, not to raise a number.

## Naming and files

- A name tells a reader what the thing is or does without opening its definition. Someone who has never seen the code should be able to guess it from the name alone.
- Function and method names start with a verb and say what they do: `getSecret` or `createSecret`, not `secret`; `parseConfig`, not `config`. Vague verbs that hide the action (`handle`, `process`, `manage`, `do`, `run`) are wrong on their own; name what actually happens (`rejectExpiredSession`, not `handleSession`). Framework hooks whose names are fixed (`ngOnInit`, Fastify's `onRequest`) are exempt.
- Variables, properties and types are nouns that name their content (`expiredSessions`, not `list` or `data`).
- File names are kebab-case.
- Types are PascalCase, with no `I` prefix on interfaces.
- No barrel files, except each module's `index.ts`, which is its public interface.

## Comments

Keep comments to a minimum. A comment must earn its existence: it may only say what neither the code nor its tests can express, such as a non-obvious _why_, an external constraint, or a workaround with its reason. When reviewing, ask whether the comment deserves to exist at all, not whether it is acceptable.

- Never comment _what_ the code does. Rename or restructure the code instead.
- Never commit commented-out code.
- Write TSDoc only on a module's public interface, and only where the signature and its name leave something unsaid.
