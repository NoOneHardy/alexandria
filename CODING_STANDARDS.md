# Coding Standards

How code in this repo should be written. `/code-review` checks changes against this file.

Mechanical rules live only in tool config and are not repeated here: `tsconfig` (strictness), ESLint (type-checked rules, accessibility, import boundaries, banned APIs) and Prettier (formatting). If a tool can check a rule, it belongs in that tool's config, not in this file. This file holds the judgment rules no tool can check.

## Stack

- **Language**: TypeScript everywhere, on Node LTS.
- **Workspaces** (pnpm): `frontend/` (Angular), `backend/` (Fastify), `common/` (Zod contracts, and pure rules both must apply the same way, such as `idea-matches-search.ts`).
- **Persistence**: SQLite through Drizzle ORM on `better-sqlite3`, migrations with drizzle-kit.
- **UI**: Angular Material.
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
- The answer to a save or delete, a failure included, only applies while its record is still shown. A view that can go on to another record without being rebuilt checks this before it changes state, shows an alert or navigates (`attemptWrite` in `idea-detail.component.ts`).
- Styles follow [Styles](#styles): colours, fonts and shapes come from the theme module's tokens, and every screen is checked in dark and light mode.
- Aim for an app that works with a screen reader and with the keyboard alone. Prefer Angular Material and CDK components over hand-built ones so this comes for free. There is no formal accessibility standard to meet; the angular-eslint accessibility rules are the automated floor.
- The alert that replaces a page's `h1` when loading fails takes over its `alxPageFocus`, so the focus follows the page change and a screen reader reads out the alert.

### Styles

How the app looks is in [DESIGN.md](DESIGN.md), and `/code-review` checks frontend changes against it. These are the rules for writing styles. Stylelint already enforces the mechanical ones: no raw colours, colour functions, font families or single font properties (`font-size`, `font-weight`, `line-height`) outside `frontend/src/theme/`, no `::ng-deep` and no `!important`.

- `frontend/src/theme/` owns every design token:
  - `_theme.scss` gives Material's roles the colours and type of `DESIGN.md` for both modes and declares the app tokens Material has no slot for.
  - `_controls.scss` restyles checkboxes and radio buttons.
  - `_base.scss` holds page-wide rules and the shared classes.
  - `_theme-colors.scss` is generated by `ng generate @angular/material:theme-color`; regenerate it, don't edit it.
- Every colour is written once as `light-dark(light, dark)`, also the Village's materials and its light: in dark mode its scene stands in evening light. What isn't a colour, such as how strong a light is, is written per mode in `village-light.ts`. `ThemeService` picks the mode by setting `color-scheme` on the root element.
- Components use only `--mat-sys-*` and these `--alx-*` tokens. A new colour, font or shape goes into the theme module as a token first, in both modes.

  | Token                                                                                                       | Use                                                                                                                                                                                                                                                                                                                                              |
  | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
  | `--alx-primary-hover`                                                                                       | a filled button or a link under the pointer                                                                                                                                                                                                                                                                                                      |
  | `--alx-warning`                                                                                             | Refuted, conflicts and other warnings                                                                                                                                                                                                                                                                                                            |
  | `--alx-surface-inset`                                                                                       | what is set into a surface, such as a card or raw text                                                                                                                                                                                                                                                                                           |
  | `--alx-idea-*`                                                                                              | one colour per Idea Type, for its Buildings                                                                                                                                                                                                                                                                                                      |
  | `--alx-building-*`                                                                                          | the parts of a Building drawing that don't take the Idea Type's colour, such as roof, windows, ground and the dashed outline; `--alx-building-panel` is the ground behind drawings that show a change, as on the consent screen and an Idea's page; `--alx-building-size` is how wide a screen wants its drawings, 40px unless it says otherwise |
  | `--alx-village-*`                                                                                           | the Village's materials, its light by day and in the evening, its ground and the blocks shown while it loads                                                                                                                                                                                                                                     |
  | `--alx-shadow`                                                                                              | the soft shadow of the most important surface and of what floats above the page, such as a dialog or a select's panel                                                                                                                                                                                                                            |
  | `--alx-font`                                                                                                | Figtree, for a `font` shorthand of its own                                                                                                                                                                                                                                                                                                       |
  | `--alx-title-page`, `--alx-title-lead`, `--alx-title-section`, `--alx-statement`                            | titles and statements, smaller on the phone                                                                                                                                                                                                                                                                                                      |
  | `--alx-shape-swatch`, `--alx-shape-small`, `--alx-shape-control`, `--alx-shape-section`, `--alx-shape-lead` | 4px corners for the swatch of an Idea Type; 8px corners for small marks such as chips, tags and bars; 12px, 20px and 24px corners                                                                                                                                                                                                                |
  | `--alx-target`, `--alx-page-width`, `--alx-page-padding`                                                    | sizes                                                                                                                                                                                                                                                                                                                                            |

- Text takes a type role instead of single font properties: `font: var(--mat-sys-body-large)` for main text, `body-medium` and `body-small` for supporting text, `label-large` for buttons and navigation, `label-medium` and `title-medium` for what someone scans for.
- The phone ends at 760px (`@media (width <= 760px)`).
- A screen that fills everything below the header, as the Village does, puts the class `alx-fills-screen` on its host. The shell then drops the page's width limit and padding and gives it the height that is left.
- Use the shared classes from `_base.scss` before writing new component styles: `alx-surface` (a page-level surface), `alx-card`, `alx-chip`, `alx-eyebrow`, `alx-tag`, `alx-meta`, `alx-code-block`, `alx-warning` (with `alx-warning-error` for what failed and `alx-warning-action` for one with its button at the end), `alx-error`, `alx-value-box` (a value someone reads off or copies, under its label in an outlined box), `alx-actions` (a row of buttons), `alx-inline-form` (a form on one line, its button after the field), `alx-row` (a list entry with its action at the end) with `alx-row-text` (what it says when that is more than a line) and `alx-row-lead` (what such a row is about, such as the Question itself), `alx-entries` (the entries of one part of a record, with what adds to them below), `alx-open-form` (a form that stands open where its result will stand), `alx-tile` with `alx-tile-label` and `alx-tile-hint` (a `mat-radio-button` shown as a tile), `alx-notice` (on an `alx-surface`: what a page says in place of its content, such as that there is none yet, that it is gone or that it could not be loaded, with the one way on), `alx-placeholder` (a grey shape where content is still loading, sized by the component), `alx-solo` (a screen that is one message on a surface, such as a Connect Request that is loading or was not found, or a Village that could not be loaded), `alx-outside` with `alx-app-name` (the frame every screen outside the app shares: it fills the window, its buttons are 44px tall, and it carries the name Alexandria), `alx-danger` (the filled button that confirms a deletion), `alx-stretched-link` (a link that reaches over the whole of what it names, such as a row of a list, which is positioned so that the link ends there), `alx-swatch` with `alx-swatch-<idea type>` (the colour of an Idea Type beside its name) and `alx-visually-hidden` (text for screen readers only).
- A part of a record that is shown as a closed row with a one-line summary, such as the Questions of an Idea, is an `alx-summary-row` (`shared/components/summary-row/`); the rows of one record stand on one surface. A text that may be very long, such as an answer, is shown with `alx-long-text`, which shortens it and offers "Show all".
- A screen outside the app, such as Log in, is built with `alx-outside-app` (`auth/components/outside-app/`): it gives the name Alexandria, the centred message and the street of invented Buildings. Its `deadEnd` marks a screen where the person can't go on, such as a refusal. Inside it, headings and paragraphs break long names, `alx-actions` is centred, and `alx-next-step` sets the buttons that lead on apart from the message. The consent screen for an Agent is the one exception, as its record in `docs/design/log-in-and-connect/` decided: it has two columns, two buttons and no street, so it takes only `alx-outside` and `alx-app-name` and lays out the rest itself.
- Use an Angular Material or CDK component before building one by hand: `mat-form-field` for fields, `matButton` for buttons, `mat-checkbox` and `mat-radio-button` for choices, `MatDialog` for dialogs. The Question and Assumption list builder is the one hand-built control; copy its approach if another is ever needed. The groups above the list of Ideas are the one choice built from buttons, because `DESIGN.md` asks for buttons with counts: each is a `matButton` with `aria-pressed`, not a `mat-button-toggle`. The message with Undo (`alx-message`) is the one hand-built surface where Material has a component: `MatSnackBar` can't stay open while focused, take Ctrl+Z or keep clear of the button for the next stage. Its buttons are `matButton` and `matIconButton`.
- A feature with a `mat-form-field` provides `MAT_FORM_FIELD_DEFAULT_OPTIONS` with `FormFieldDefaultsService` in its routes, as `ideas.routes.ts` does, so its fields are outlined. In `app.config.ts` it would pull Angular's forms code into the initial bundle.
- Restyle a Material component through its override mixin (`mat.<component>-overrides`) or its `--mat-*` tokens. Style Material's internal DOM classes only in the theme module.
- A variant several screens use, like the Blocking control (`alx-toggle` on a `mat-checkbox`), lives in the theme module. A variant one screen uses lives in that component's styles and calls the override mixin there, as the Assumption state radios do.
- Interactive targets are at least `--alx-target` (40px) tall, and focus rings stay visible in both modes.
- Don't add a transition or animation that the reduced-motion rule in `_base.scss` can't turn off. The rule covers only CSS, so an animation in the Village's scene reads `prefers-reduced-motion` itself and follows it when it changes: the cars on busy roads then stay parked where they are.
- Add every new screen, and every new state of a screen such as an open editor or dialog, to `e2e/accessibility.spec.ts`. It scans in both colour schemes.
- The Village's scene is for display only and is not built for screen readers: "Ideas" in the header is the accessible way out. Its controls and its messages, such as the one without WebGL, are in the scan; the states of the scene, such as a hovered Building, are not.

### Forms

Every value a person enters, even a search box that submits nothing, lives in a Signal Forms model. Buttons and toggles that save at once, such as Reopen, are not form values.

- A form that submits defines `submission.action`. Submitting a form without one does nothing.
- Business rules are the Zod schemas in `common/`. A form applies the matching schema with `validateText` from `shared/validation/`, and a rule the backend also needs goes into `common/` first. A custom validator covers only what no contract does, such as choosing an Idea to link.
- Each validation message is written beside its rule in a `validation/` file, and templates print the field's errors rather than test error kinds one by one.
- Text is judged trimmed, as it will be saved. Text of only spaces counts as empty.
- Errors show only on a field that is touched and invalid. Submitting touches every field, and an invalid form does not submit. Material fields print errors in `mat-error`; other controls, such as radio groups, in an alert paragraph.
- Every length-limited text field shows its trimmed length and maximum, except where a count doesn't help, such as a pasted link.
- Text that isn't saved yet is kept with `DraftService` (`shared/services/`) under a key that names its form, so it survives changing the page, reloading and logging in again after the session ended; logging out on purpose removes every draft. Capturing and adding a Problem keep no draft.
- On an Idea's page no form is open until `IdeaFormsService` is asked to open it. The button that opens one carries `alxFormOpener`, which also gives it the focus back when the form closes; the form carries `alxOpenForm`, which closes it on Escape, and holds an `alx-idea-save-refusal` that says why a save failed. A form for one text is an `alx-idea-draft-form`: it keeps its draft, together with what is chosen beside the text (`choice`), closes on Escape with the draft kept and on Cancel with the draft discarded and an Undo. A save that the end of the session interrupted has its form open again when the person is back from logging in.
- A form in a child component receives its save as a function input returning `Promise<boolean>` and awaits it in `submission.action`: on `true` it clears or closes itself, on `false` it keeps the draft. This is the one exception to handing data back through `output()`. The parent still shows page alerts. A save that can be refused for one field, such as a taken Title, returns `Promise<SaveResult>` instead, so that the form shows that refusal on its own field.
- While a save runs, the submit button is `[disabled]` with `disabledInteractive`, so it keeps focus.
- A refusal that belongs to one field, such as a taken Title, is returned from `submission.action` as an error on that field. Conflicts and general failures stay page alerts, except on an Idea's page, where `alx-idea-save-refusal` shows them where the change was started.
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
