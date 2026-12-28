# Coding Standards

How code in this repo should be written. `/code-review` checks changes against this file.

Mechanical rules live only in tool config and are not repeated here: `tsconfig` (strictness), ESLint (type-checked rules, accessibility, import boundaries, banned APIs) and Prettier (formatting). If a tool can check a rule, it belongs in that tool's config, not in this file. This file holds the judgment rules no tool can check.

## Stack

- **Language**: TypeScript everywhere, on Node LTS.
- **Workspaces** (pnpm): `frontend/` (Angular), `backend/` (Fastify), `common/` (Zod contracts, and pure rules both must apply the same way, such as `idea-matches-search.ts`).
- **Persistence**: SQLite through Drizzle ORM on `better-sqlite3`, migrations with drizzle-kit.
- **UI**: controls of our own on native elements, with the Angular CDK for behaviour. See [ADR-0005](docs/adr/0005-own-controls-instead-of-angular-material.md).
- **Tests**: Vitest everywhere, Playwright for end-to-end flows.
- **Deployment**: Docker Compose with a Caddy reverse proxy serving plain HTTP (HTTPS is left to the operator's own reverse proxy in front of it), the static frontend, and one backend process serving `/api` and `/mcp`. See [ADR-0001](docs/adr/0001-single-backend-process.md) and [ADR-0002](docs/adr/0002-backend-as-oauth-authorization-server.md).

## Contracts

- Zod schemas in `common/` are the single source of truth for every boundary: HTTP request and response bodies, MCP tool inputs and outputs, and the types the frontend consumes.
- Types at a boundary are inferred from their schema (`z.infer`), never written by hand beside it.

## Backend

- `backend/src` is sorted by feature first. Next to `main.ts` sit `app/` (building the Fastify app), `config/`, `db/` (opening the database and running migrations), `shared/` (code and types several features use) and one folder per feature (`accounts/`, `auth/`, `mcp/`, …). There are no technical-layer folders such as `http/` or `modules/`.
- A feature is a deep module: a small public interface in its `index.ts` hiding persistence and logic behind it. Other features import it only through `index.ts`.
- A feature's core logic sits at its root next to `index.ts`. Everything else goes into one of these role folders:

  | Folder     | Holds                                                    |
  | ---------- | -------------------------------------------------------- |
  | `models/`  | types, interfaces and enums                              |
  | `errors/`  | error classes                                            |
  | `routes/`  | Fastify route plugins                                    |
  | `tools/`   | MCP tools                                                |
  | `tables/`  | Drizzle tables                                           |
  | `testing/` | test helpers, never imported by production code or built |

- A feature that grows a distinct part gives it a topic subfolder (for example `auth/authorization-server/`) with the same layout inside. Any folder that is neither a role folder nor a topic subfolder needs the maintainer's approval first.
- Types several features use live in `shared/models/`. Test helpers live in the `testing/` folder of the feature they drive; generic ones in `shared/testing/`.
- The `mcp` feature holds only the transport: the `/mcp` endpoint and building the MCP server. Each MCP tool lives in the `tools/` folder of the feature whose data it uses.
- Each Drizzle table lives in the `tables/` folder of the feature that owns it.
- Fastify routes and MCP tools are thin adapters. They validate input with the contract, call a feature's public interface, and map the result. They hold no business logic and never touch the database.
- A route file exports a Fastify plugin registered with `app.register(meRoutes, {accounts})`. Hooks, decorators and error handlers that must reach every route are registered by a plain function instead, because a plugin's are encapsulated to its own routes.
- Drizzle is used directly inside features. There is no repository or data-access interface wrapped around it.
- Write functions and plain objects. Use classes only for error types.
- Modules throw typed domain errors (e.g. `IdeaNotFound`). Each adapter maps errors in exactly one place: RFC 9457 problem details for HTTP, an `isError` tool result for MCP. Unexpected errors are logged and returned as a generic 500 or tool error.
- Configuration is parsed once at startup with a Zod schema, and the process fails fast on invalid config. The rest of the code receives typed config and never reads the environment itself.
- Log through Fastify's pino logger, with structured fields rather than interpolated strings.

## Frontend

- `frontend/src/app` is sorted by feature first, like the backend. At its root sit only the root component, the root routes and the app config, next to `shared/` (code several features use) and one folder per feature (`auth/`, …).
- A feature's root holds only its `<feature>.routes.ts`, which is its public interface, like `index.ts` on the backend. The root routes load it lazily with `loadChildren`. Everything else goes into one of these role folders, which `shared/` uses too:

  | Folder        | Holds                                                                                                                                             |
  | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `components/` | one folder per component, with its `.ts`, `.html`, `.scss`                                                                                        |
  | `models/`     | types, interfaces and enums                                                                                                                       |
  | `services/`   | services, the only code that makes HTTP requests                                                                                                  |
  | `directives/` | directives                                                                                                                                        |
  | `pipes/`      | pipes                                                                                                                                             |
  | `guards/`     | route guards                                                                                                                                      |
  | `validation/` | form schemas, custom validators and their messages                                                                                                |
  | `scene/`      | three.js builders of scene objects, one per file (`build-brick.ts`), and the helpers that work on the scene, such as picking (`pick-building.ts`) |
  | `testing/`    | test helpers, never imported by production code or built                                                                                          |

- Any other folder needs the maintainer's approval first.
- A component without styles has no `.scss` file.
- Components are named after what they show, with no `Page` or `Screen` suffix, whether they are routed or not (`LoginComponent`).
- Services are named `<name>.service.ts` even when they only wrap an API; there are no `api` or `client` suffixes.
- Shared components, and components used in several places, take their data through `input()` and hand it back through `output()` rather than reading services, so they stay free of state. A component may break this when it has a reason.
- An input that every caller binds is `input.required`, so that a forgotten binding fails to compile. A default is for an input that some callers leave out on purpose.
- A class member is `private` unless the template uses it, then `protected`. Only what a parent or another class reads is public.
- Use modern Angular only:
  - standalone components, no NgModules
  - signals for state
  - zoneless change detection with `OnPush`
  - built-in control flow (`@if`, `@for`)
  - `inject()` instead of constructor injection
  - Signal Forms (see [Forms](#forms))
- Use RxJS only where the data really is a stream (HTTP, events). Expose state as signals.
- State that more than one load can set keeps only the newest load's answer: loads answer out of order, and an older answer must not overwrite a newer one (`latestLoadNumber` in `problem-list.component.ts`).
- The answer to a save or delete, a failure included, only applies while its record is still shown. A view that can go on to another record without being rebuilt checks this before it changes state, shows an alert or navigates (`attemptWrite` in `idea-writes.service.ts`).
- Styles follow [Styles](#styles), and every screen is checked in dark and light mode.
- Aim for an app that works with a screen reader and with the keyboard alone. Prefer native elements, which bring much of this with them, and the CDK for what they lack. What a control of our own does with the keyboard and tells a screen reader is ours to test in Playwright. There is no formal accessibility standard to meet; the angular-eslint accessibility rules are the automated floor.
- The alert that replaces a page's `h1` when loading fails takes over its `alxPageFocus`, so the focus follows the page change and a screen reader reads out the alert.

### Styles

How the app looks is decided by the running app and [DESIGN.md](DESIGN.md), which also says when a prototype counts first. These are the rules for writing styles and shared controls. Stylelint already enforces the mechanical ones: no raw colours, colour functions, font families or single font properties (`font-size`, `font-weight`, `line-height`) outside `frontend/src/theme/`, no `::ng-deep` and no `!important`.

- Controls are native elements styled by the theme, with a small shared component or directive only where behaviour is needed, such as a menu or a dialog. A button that switches something on or chooses one of a group carries its state in `aria-pressed`. The CDK helps with focus, overlays, dialogs, live announcements and copying. See [ADR-0005](docs/adr/0005-own-controls-instead-of-angular-material.md).
- `frontend/src/theme/` owns every design token: components take colours, fonts and shapes only from tokens. A new one goes into the theme first, with a comment where its name doesn't say what it is for.
- Every colour is written once as `light-dark(light, dark)`, also the Village's materials and its light. What isn't a colour, such as how strong a light is, is written per mode in `village-light.ts`. `ThemeService` picks the mode by setting `color-scheme` on the root element.
- Text takes a type role (`font: var(--…)`) instead of single font properties.
- Styles for the phone go into `@media (width <= 760px)`.
- Use a shared class before writing new component styles. `_base.scss` holds them, `_controls.scss` those on a control and `_overlays.scss` those of what opens over the page; the comment above each says what it is for. A new shared class gets such a comment there, and no entry here.
- A screen that fills everything below the header, as the Village does, puts the class `alx-fills-screen` on its host. The shell then drops the page's width limit and padding and gives it the height that is left.
- A part of a record that is shown as a closed row with a one-line summary, such as the Questions of an Idea, is an `alx-summary-row` (`shared/components/summary-row/`). A text that may be very long, such as an answer, is shown with `alx-long-text`, which shortens it and offers "Show all".
- A final action asks first with `ConfirmationService` (`shared/services/`). What it changes for good, such as a list of Ideas, goes into its `details`. One that may also have to refuse, such as while Ideas keep a Problem from being deleted, and any other dialog open with the CDK's `Dialog`, and one that has an address with `RoutedDialogService`. A Merge asks with `alx-merge-confirmation` (`ideas/components/merge-confirmation/`), which names the Ideas it freezes and the Proposals it turns stale. Graduating asks with `alx-graduation-confirmation` (`ideas/components/graduation-confirmation/`), which stays open until the answer is there.
- A short task that can start on any screen, such as capturing or adding a Problem, is an `alx-sheet` (`shared/components/sheet/`), laid out with the `alx-sheet-*` classes. It is a route in the shell's outlet `sheet`, so it has an address and the screen below stays as it is; `SheetService` opens and closes it. What opens over the form of a sheet, such as a related Idea, is a child route of the sheet, opened and closed with `openInside` and `closeInside`, so the browser's Back leaves it before the sheet. `closeAndOpen` leaves the sheet for another page. What a sheet starts with travels in a service that hands it out once, such as `CaptureForProblemService`, which opens the capture form for a Problem. While one is open, `router.navigate(['/…'])` keeps it: a navigation that must close it names the outlet, as `ExpiredSessionService` does.
- A screen outside the app, such as Log in, is built with `alx-outside-app` (`auth/components/outside-app/`). Its `deadEnd` marks a screen where the person can't go on, such as a refusal. The consent screen for an Agent has a layout of its own, so it takes only `alx-outside` and `alx-app-name`.
- Choosing one of all Ideas in a search, such as to link it, is an `alx-idea-search` (`shared/components/idea-search/`): it offers the likely ones first and disables those that can't be chosen, with the reason. `showsBuildings` draws each Idea beside its Title. The merge view has a search of its own (`alx-merge-picker`), which stays open to add several.
- Why an Idea needs the person comes from `findIdeaNeed` (`shared/services/`) wherever it is shown, and its words from the pipe `ideaNeedText`.
- A menu opens with `alxMenuTrigger` (`shared/directives/`), like that of the Account in the shell. Its entries are buttons, also those that open a page: on a link the CDK closes the menu at Space without following it. In an `alx-item` the trigger also carries `menuPlace="in-row"`.
- What differs on the phone in more than its styles, such as the entries of a menu, reads `ScreenSizeService` (`shared/services/`).
- The message with Undo is `alx-message` (`shared/components/message/`). Two actions stand below its text on the phone, a single one beside it. It stays open while it is focused, takes Ctrl+Z and keeps clear of the button for the next stage.
- Don't add a transition or animation that the reduced-motion rule in `_base.scss` can't turn off. The rule covers only CSS, so an animation in the Village's scene reads `prefers-reduced-motion` itself and follows it when it changes: the cars on busy roads then stay parked where they are.
- Add every new screen, and every new state of a screen such as an open editor or dialog, to `e2e/accessibility.spec.ts`. It scans in both colour schemes.
- The Village's scene is for display only and is not built for screen readers: "Ideas" in the header is the accessible way out. Its controls and its messages, such as the one without WebGL, are in the scan; the states of the scene, such as a hovered Building, are not.

### Forms

Every value a person enters, even a search box that submits nothing, lives in a Signal Forms model. Buttons and toggles that save at once, such as Reopen, are not form values.

- A form that submits defines `submission.action`. Submitting a form without one does nothing.
- Business rules are the Zod schemas in `common/`. A form applies the matching schema with `validateText` from `shared/validation/`, and a rule the backend also needs goes into `common/` first. A custom validator covers only what no contract does, such as choosing an Idea to link.
- Each validation message is written beside its rule in a `validation/` file, and templates print the field's errors rather than test error kinds one by one.
- Text is judged trimmed, as it will be saved. Text of only spaces counts as empty.
- Errors show only on a field that is touched and invalid. Submitting touches every field, and an invalid form does not submit. The error is announced to a screen reader, and its field names it with `aria-describedby`.
- A field is an `alx-field` (`shared/components/field/`) around a native control with `alxFieldControl`. It shows the label, the hint, the error and the count, and tells a screen reader about them.
- A native radio button of a field that may still be without a choice carries `[alxRadioChoice]` with its value beside the `[formField]` of the group (`shared/directives/`).
- Every length-limited text field shows its trimmed length and maximum once the text is longer than 70% of it, except where a count doesn't help, such as a pasted link. `alx-field` does this from its `limit`.
- Text that isn't saved yet is kept with `DraftService` (`shared/services/`) under a key that names its form, so it survives changing the page, reloading and logging in again after the session ended; logging out on purpose removes every draft. Capturing and adding a Problem keep no draft: closing the form discards the text, and only the end of the session carries it over the login page (`KeptCaptureService`, `KeptProblemService`).
- On the page of an Idea or a Problem no form is open until its `FormsService` (`shared/services/`), on an Idea's page the `IdeaFormsService` built on it, is asked to open it. The button that opens one carries `alxFormOpener`, which also gives it the focus back when the form closes, and an entry of a menu calls `open` with the ID of the menu's button instead; the form carries `alxOpenForm`, which closes it on Escape, and holds an `alx-save-refusal` that says why a save failed. A form for one text is an `alx-draft-form`: it keeps its draft, together with what is chosen beside the text (`choice`), closes on Escape with the draft kept and on Cancel with the draft discarded and an Undo. A save that the end of the session interrupted has its form open again when the person is back from logging in. The one form that always stands open is `alx-graduation-form`, on the page of a Ready Idea and in the card, because its link is the decision itself. Both share the typed link through `GraduationLinkDraftsService`.
- What shows an Idea and changes it, its page and the card that leads the start page, provides `IdeaWritesService` for itself and connects to it. It saves one change after the other, says where a change was started why it was not saved and offers Undo. The changes both offer are in `IdeaActionsService`, the decisions on new Core Statements in `IdeaDecisionsService`. A Merge Proposal concerns several Ideas, so it is decided with `MergeDecisionService`, which stands beside `IdeaWritesService` and sends nothing through it.
- A change on an Idea's page without a form, such as moving it, goes through `send` in `IdeaWritesService`, so that its failure offers "Try again". The failure stands at the top of the page, or beside its button when `send` gets a place, whose key `IdeaFormsService` builds (`buildNextStageKey`).
- A form in a child component receives its save as a function input returning `Promise<boolean>` and awaits it in `submission.action`: on `true` it clears or closes itself, on `false` it keeps the draft. This is the one exception to handing data back through `output()`. The parent still shows page alerts. A save that can be refused for one field, such as a taken Title, returns `Promise<SaveResult>` instead, so that the form shows that refusal on its own field. An `alx-draft-form` gets only `true` or `false`: its page keeps the refused text and refuses it in `validateText`, so that the reason is still there when the form is opened again.
- While a save runs, the submit button has `aria-disabled` instead of `disabled` and ignores a press, so it keeps focus.
- A form that adds something new saves it through `OnceOnlySaveService` (`shared/services/`), so that trying again after a lost answer never adds it twice.
- A refusal that belongs to one field, such as a taken Title, is returned from `submission.action` as an error on that field. Conflicts and general failures stay page alerts, except on the page of an Idea or a Problem, where `alx-save-refusal` shows them where the change was started.
- A template `(input)` handler that reshapes what was typed changes the element's own value. `[formField]` reads the element after the handler runs, so a model write there is overwritten (`joinLines` in `entry-list.component.ts`).
- Items of an array field are objects, such as `{text}` in `EntryDraft`. Signal Forms keeps each item's field by object identity, so a list of plain strings hands the fields to the wrong items when one is inserted or removed.

## Security

- Every OAuth flow, whether Alexandria is the client (login) or the authorization server (MCP), follows the OAuth 2.0 Security Best Current Practice ([RFC 9700](https://www.rfc-editor.org/rfc/rfc9700)):
  - `state` and PKCE verifiers are bound to the browser that started the flow and are single-use.
  - Redirect URIs match a registered value exactly.
  - Authorization codes and tokens are short-lived and stored only as hashes.

## Testing

- Test through public interfaces. Backend tests drive the HTTP routes and MCP tools against a real in-memory SQLite database.
- The one exception: a backend spec may call an internal function directly when every one of these holds. `locate-neighbourhoods.spec.ts` is the example.
  - The function is pure: its result depends only on its arguments, and it changes nothing else.
  - The spec checks rules that hold for every input, over inputs generated from a fixed seed. Hand-picked cases go through the public interface.
  - As many inputs as it takes to find a violation would be too slow through the public interface.
  - Each rule also has an example tested through the public interface.
  - Each test was seen to fail with its rule broken in the code, and the pull request says so.
  - Each test takes under half a second when its spec file runs alone, and the pull request gives the time. A slower one can time out under the parallel load of `pnpm check`.
  - The spec imports that one function, and otherwise only what it needs to read the function's arguments and result.
  - The maintainer approved the spec, and it is listed in `specsOfInternals` in `eslint.config.ts`.
- Every route and MCP tool has a test for its success response, not only for its failures.
- Never mock our own modules or the database. Fake only external systems (e.g. GitHub).
- Build backend features test-first. On the frontend, test first where the code holds real logic.
- Frontend unit tests cover class logic only (signals, computed state, services). A component's class logic is tested on the `componentInstance` that `TestBed.createComponent` builds, never through its rendered template. Rendering, what the user sees and can do, is tested in the Playwright suite.
- Use Playwright for the key end-to-end flows and for the rendering behaviour the frontend unit tests leave out, not for every screen.
- A Playwright test reaches the state it starts from over the API (`captureIdeaOverApi`, `changeIdea`, `logInAndCaptureReadyIdea`) and uses the UI for what it is about: capturing an Idea by hand takes a browser about 50 times as long as the request. Each action has one test at least that does it by hand. A test from before this rule follows it once it is changed.
- A Playwright locator matches part of its text (`exact: false`) only when the text is huge, such as a long Idea description.
- There is no coverage threshold. A test exists to pin down behaviour, not to raise a number.
- A spec sits beside the file it tests and is named after it with `.spec.ts` chained on (`me.routes.spec.ts`). A file needs no spec of its own when its behaviour is covered through a public interface.
- A spec that covers a flow across several files is named after the flow (`oauth-flow.spec.ts`) and sits at the root of the feature it exercises.
- Test setup that a second spec would copy moves into a test helper both use.
- In a spec whose tests share one app (`connectAgentOverMcpInHooks('per-file')`), Titles are unique across the file: a Title constant such as `KETTLE_TITLE` is saved by one test at most, other saves take `uniqueTitle()` or `uniqueProblemTitle()`, and a deliberate clash is built from the earlier Title (`holder.title.toUpperCase()`).
- A spec that compares a whole record with `toEqual` builds the expected value with a helper that fills the fields the case leaves out with their defaults (`buildContribution`), so a new field changes one helper, not every spec.

## Naming and files

- A name tells a reader what the thing is or does without opening its definition. Someone who has never seen the code should be able to guess it from the name alone.
- Function and method names start with a verb and say what they do: `getSecret` or `createSecret`, not `secret`; `parseConfig`, not `config`. Vague verbs that hide the action (`handle`, `process`, `manage`, `do`, `run`) are wrong on their own; name what actually happens (`rejectExpiredSession`, not `handleSession`). Framework hooks whose names are fixed (`ngOnInit`, Fastify's `onRequest`) are exempt.
- Variables, properties and types are nouns that name their content (`expiredSessions`, not `list` or `data`).
- Types are PascalCase, with no `I` prefix on interfaces.
- A module-level constant with a fixed literal value is named in `SCREAMING_SNAKE_CASE` and exported under that name (`MCP_SCOPE`, `SESSION_COOKIE_NAME`). Values built at runtime (Zod schemas, Drizzle tables, generated keys) stay camelCase.
- Every constant in production code has one owner, and everyone else imports it, so a value is typed out once. Spec files are exempt: a spec may write a test value inline, even one another spec or a test helper also writes.
- A test value is named after the role it plays in the tests and the thing it belongs to (`KETTLE_STATEMENT`, `REWORDED_KETTLE_ASSUMPTION`, `KETTLE_REFUTING_NOTE`), not after the words of its text (`WHO_SHARES`).

### One export per file

- Every TypeScript file has at most one export, and the file is named after it in kebab-case: `createAccounts` lives in `create-accounts.ts`. Types, interfaces, enums and constants count as exports.
- Two exceptions:
  - A feature's `index.ts`, which re-exports its public interface and defines nothing. It is the only barrel file.
  - A type derived directly from the file's export (`z.infer<typeof accountSchema>`, `typeof accounts.$inferSelect`, `ReturnType<typeof createBrowser>`) may sit beside it. A type that adds anything, such as `Actor & {agent: Agent}`, gets its own file.
- A function's options type stays unexported in the function's file. A caller that needs it writes `Parameters<typeof buildApp>[1]`.
- Each constant gets its own file next to its owner. There is no constants folder.
- A suffix says what a file holds:

  | Suffix          | Exports                                                                                                                   |
  | --------------- | ------------------------------------------------------------------------------------------------------------------------- |
  | `.error.ts`     | an error class, `not-logged-in.error.ts` → `NotLoggedInError`                                                             |
  | `.routes.ts`    | a Fastify route plugin, `me.routes.ts` → `meRoutes`; in the frontend, a feature's routes, `auth.routes.ts` → `authRoutes` |
  | `.tool.ts`      | an MCP tool, `whoami.tool.ts` → `whoamiTool`                                                                              |
  | `.table.ts`     | a Drizzle table, `accounts.table.ts` → `accounts`                                                                         |
  | `.component.ts` | a component, `login.component.ts` → `LoginComponent`                                                                      |
  | `.service.ts`   | a service, `session.service.ts` → `SessionService`                                                                        |
  | `.guard.ts`     | a route guard, `auth.guard.ts` → `authGuard`                                                                              |
  | `.directive.ts` | a directive, `autofocus.directive.ts` → `AutofocusDirective`                                                              |
  | `.pipe.ts`      | a pipe, `relative-time.pipe.ts` → `RelativeTimePipe`                                                                      |
  | `.spec.ts`      | nothing: the tests of the file it is named after                                                                          |

  The rule has no exceptions: the root component is `app.component.ts` → `AppComponent`. A class carries its type as a suffix as well as its file.

## Types

- Avoid type assertions (`as`, `<T>value`) in production code: a wrong assumption should fail loudly, not slip through. Parse untyped data, such as a library's untyped bag or `JSON.parse` output, with a Zod schema instead. `as const` is fine.
- A cast that can't be avoided gets an `eslint-disable-next-line` comment saying why.
- Specs and test helpers may cast.

## Comments

Keep comments to a minimum. A comment must earn its existence: it may only say what neither the code nor its tests can express, such as a non-obvious _why_, an external constraint, or a workaround with its reason. When reviewing, ask whether the comment deserves to exist at all, not whether it is acceptable.

- Never comment _what_ the code does. Rename or restructure the code instead.
- Never commit commented-out code.
- Write TSDoc only on a module's public interface, and only where the signature and its name leave something unsaid. A backend feature's public interface is what its `index.ts` re-exports.
