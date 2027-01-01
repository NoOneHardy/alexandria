# Coding Standards

How code in this repo should be written. `/code-review` checks changes against this file.

It holds only the judgment rules no tool can check. What a tool can check belongs in that tool's config (`tsconfig`, ESLint, Stylelint, Prettier), whose message says what to do, and isn't repeated here.

## Contracts

- Zod schemas in `common/` are the single source of truth for every boundary: HTTP request and response bodies, MCP tool inputs and outputs, and the types the frontend consumes. Pure rules that backend and frontend must apply the same way, such as `idea-matches-search.ts`, live there too.
- Types at a boundary are inferred from their schema (`z.infer`), never written by hand beside it.

## Folders

- `backend/src` and `frontend/src/app` are sorted by feature first: one folder per feature next to `shared/` (code and types several features use) and what starts the app. There are no technical-layer folders such as `http/` or `modules/`.
- Inside a feature, all but the files at its root goes into the role folder for its kind, such as `errors/` or `models/` (only types, interfaces and enums). The `alexandria/role-folders` rule in `eslint.config.ts` lists them. A backend feature that grows a distinct part gives it a topic subfolder, like `auth/authorization-server/`, with the same layout inside. **Any other folder needs the maintainer's approval first.**
- Test helpers live in the `testing/` folder of the feature they drive; generic ones in `shared/testing/`.

## Backend

- A feature is a deep module: a small public interface in its `index.ts` hiding persistence and logic behind it. Its core logic sits at its root next to `index.ts`.
- The `mcp` feature holds only the transport: the `/mcp` endpoint and building the MCP server. Each MCP tool lives in the feature whose data it uses, each Drizzle table in the feature that owns it.
- Fastify routes and MCP tools are thin adapters. They validate input with the contract, call a feature's public interface, and map the result. They hold no business logic.
- A route file exports a Fastify plugin registered with `app.register(meRoutes, {accounts})`. Hooks, decorators and error handlers that must reach every route are registered by a plain function instead, because a plugin's are encapsulated to its own routes.
- Drizzle is used directly inside features. There is no repository or data-access interface wrapped around it.
- Write functions and plain objects. Use classes only for error types.
- Modules throw typed domain errors (e.g. `IdeaNotFound`). Each adapter maps errors in exactly one place: RFC 9457 problem details for HTTP, an `isError` tool result for MCP. Unexpected errors are logged and returned as a generic 500 or tool error.
- Configuration is parsed once at startup with a Zod schema, and the process fails fast on invalid config.
- Log through Fastify's pino logger, with structured fields rather than interpolated strings.

## Frontend

- A feature's root holds only its `<feature>.routes.ts`, which is its public interface. The root routes load it lazily with `loadChildren`.
- Components are standalone; there are no NgModules.
- Components are named after what they show, with no `Page` or `Screen` suffix, whether they are routed or not (`LoginComponent`).
- Only services make HTTP requests. They are named `<name>.service.ts` even when they only wrap an API; there are no `api` or `client` suffixes.
- Shared components, and components used in several places, take their data through `input()` and hand it back through `output()` rather than reading services, so they stay free of state. A component may break this when it has a reason.
- An input that every caller binds is `input.required`, so that a forgotten binding fails to compile. A default is for an input that some callers leave out on purpose.
- A class member is `private` unless the template uses it, then `protected`. Only what a parent or another class reads is public.
- State lives in signals. Use RxJS only where the data really is a stream (HTTP, events), and expose its state as signals.
- State that more than one load can set keeps only the newest load's answer: loads answer out of order, and an older answer must not overwrite a newer one (`latestLoadNumber` in `problem-list.component.ts`).
- The answer to a save or delete, a failure included, only applies while its record is still shown. A view that can go on to another record without being rebuilt checks this before it changes state, shows an alert or navigates (`attemptWrite` in `idea-writes.service.ts`).
- Aim for an app that works with a screen reader and with the keyboard alone. Prefer native elements, which bring much of this with them, and the CDK for what they lack. What a control of our own does with the keyboard and tells a screen reader is ours to test in Playwright. There is no formal accessibility standard to meet; the angular-eslint accessibility rules are the automated floor.
- The alert that replaces a page's `h1` when loading fails takes over its `alxPageFocus`, so the focus follows the page change and a screen reader reads out the alert.

### Shared parts

Use these before building one of your own. The comment on each says how it works; read it first.

| For                                                               | Use                                                                    |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------- |
| A part of a record as a closed row with a one-line summary        | `alx-summary-row`                                                      |
| A text that may be very long                                      | `alx-long-text`                                                        |
| Asking before a final action                                      | `ConfirmationService`                                                  |
| Asking before a Merge, before Graduating                          | `alx-merge-confirmation`, `alx-graduation-confirmation`                |
| A final action that may also have to refuse, and any other dialog | the CDK's `Dialog`, or `RoutedDialogService` when it has an address    |
| A short task that can start on any screen, such as capturing      | `alx-sheet` with `SheetService`                                        |
| A screen outside the app, such as Log in                          | `alx-outside-app`                                                      |
| A screen that fills everything below the header, like the Village | the class `alx-fills-screen` on its host (`shell.component.scss`)      |
| Choosing one of all Ideas in a search                             | `alx-idea-search`; to add several to a Merge, `alx-merge-picker`       |
| Why an Idea needs the person                                      | `findIdeaNeed`, with its words from the pipe `ideaNeedText`            |
| A menu                                                            | `alxMenuTrigger`                                                       |
| What differs on the phone in more than its styles                 | `ScreenSizeService`                                                    |
| A message, also with Undo                                         | `MessageService`, shown by `alx-message`                               |
| A form field with its label, hint, error and count                | `alx-field` around a native control with `alxFieldControl`             |
| A radio button of a field that may still be without a choice      | `alxRadioChoice`                                                       |
| A form for one text of an Idea or a Problem                       | `alx-draft-form`                                                       |
| Any other form on the page of an Idea or a Problem                | `alxOpenForm`, holding an `alx-save-refusal`                           |
| Opening and closing the forms of such a page                      | `FormsService`, on an Idea's page `IdeaFormsService`; `alxFormOpener`  |
| Text that isn't saved yet                                         | `DraftService`                                                         |
| Saving something new, never twice                                 | `OnceOnlySaveService`                                                  |
| Changing an Idea where it is shown                                | `IdeaWritesService`                                                    |
| Changes both the Idea's page and the start page offer             | `IdeaActionsService`; for new Core Statements `IdeaDecisionsService`   |
| Deciding a Merge Proposal                                         | `MergeDecisionService`, beside `IdeaWritesService` and not through it  |
| Graduating an Idea                                                | `alx-graduation-form`, with `GraduationLinkDraftsService` for the link |

### Styles

How the app looks is decided by the running app and [DESIGN.md](DESIGN.md), which also says when a prototype counts first. These are the rules for writing styles and shared controls.

- Controls are native elements styled by the theme, with a small shared component or directive only where behaviour is needed, such as a menu or a dialog. A button that switches something on or chooses one of a group carries its state in `aria-pressed`. The CDK helps with focus, overlays, dialogs, live announcements and copying. See [ADR-0005](docs/adr/0005-own-controls-instead-of-angular-material.md).
- `frontend/src/theme/` owns every design token: components take shapes, too, only from tokens. A new one goes into the theme first, with a comment where its name doesn't say what it is for. Text takes a type role (`font: var(--…)`).
- Every colour is written once as `light-dark(light, dark)`, also the Village's materials and its light. What isn't a colour, such as how strong a light is, is written per mode in `village-light.ts`.
- Styles for the phone go into `@media (width <= 760px)`.
- Use a shared class before writing new component styles. `_base.scss` holds them, `_controls.scss` those on a control and `_overlays.scss` those of what opens over the page; the comment above each says what it is for. A new shared class gets such a comment there, and no entry here.
- Don't add a transition or animation that the reduced-motion rule in `_base.scss` can't turn off. The rule covers only CSS, so an animation in the Village's scene reads `prefers-reduced-motion` itself and follows it when it changes: the cars on busy roads then stay parked where they are.
- Add every new screen, and every new state of a screen such as an open editor or dialog, to `e2e/accessibility.spec.ts`. It scans in both colour schemes.
- The Village's scene is for display only and is not built for screen readers: "Ideas" in the header is the accessible way out. Its controls and its messages, such as the one without WebGL, are in the scan; the states of the scene, such as a hovered Building, are not.

### Forms

Every value a person enters, even a search box that submits nothing, lives in a Signal Forms model. Buttons and toggles that save at once, such as Reopen, are not form values.

- Business rules are the Zod schemas in `common/`. A form applies the matching schema with `validateText` from `shared/validation/`, and a rule the backend also needs goes into `common/` first. A custom validator covers only what no contract does, such as choosing an Idea to link.
- Each validation message is written beside its rule in a `validation/` file, and templates print the field's errors rather than test error kinds one by one.
- Text is judged trimmed, as it will be saved. Text of only spaces counts as empty.
- Errors show only on a field that is touched and invalid. Submitting touches every field, and an invalid form does not submit.
- Nothing may move a button while it is pressed, or the press is lost. Answers of the server wait for the end of a press by themselves (`PressService`). What a press changes by leaving a field, such as the field's error, goes through `holdWhilePressed`, as `alx-field` does for its hint and error.
- Every length-limited text field shows its count (`limit` of `alx-field`), except where a count doesn't help, such as a pasted link.
- Text that isn't saved yet is kept as a draft. Capturing and adding a Problem keep none: closing the form discards the text, and only the end of the session carries it over the login page (`KeptCaptureService`, `KeptProblemService`).
- On the page of an Idea or a Problem no form is open until it is asked for, and Escape closes it with the draft kept. A save that the end of the session interrupted has its form open again when the person is back from logging in. The one form that always stands open is `alx-graduation-form`, on the page of a Ready Idea and in the card, because its link is the decision itself.
- A failed save is explained where the change was started: in its form, or beside its button when `send` in `IdeaWritesService` gets the button's key. A change without a form, such as moving an Idea, goes through `send`, so that its failure offers "Try again"; without a key it stands at the top of the page.
- A form in a child component receives its save as a function input returning `Promise<boolean>` and awaits it in `submission.action`: on `true` it clears or closes itself, on `false` it keeps the draft. This is the one exception to handing data back through `output()`. The parent still shows page alerts. A save that can be refused for one field, such as a taken Title, returns `Promise<SaveResult>` instead, so that the form shows that refusal on its own field. An `alx-draft-form` gets only `true` or `false`: its page keeps the refused text and refuses it in `validateText`, so that the reason is still there when the form is opened again.
- While a save runs, the submit button has `aria-disabled` instead of `disabled` and ignores a press, so it keeps focus.
- A refusal that belongs to one field is returned from `submission.action` as an error on that field. Conflicts and general failures stay page alerts, except on the page of an Idea or a Problem, where `alx-save-refusal` shows them.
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
- There is no coverage threshold. A test exists to pin down behaviour, not to raise a number.
- A spec sits beside the file it tests and is named after it with `.spec.ts` chained on (`me.routes.spec.ts`). A file needs no spec of its own when its behaviour is covered through a public interface.
- A spec that covers a flow across several files is named after the flow (`oauth-flow.spec.ts`) and sits at the root of the feature it exercises.
- Test setup that a second spec would copy moves into a test helper both use.
- In a spec whose tests share one app (`connectAgentOverMcpInHooks('per-file')`), Titles are unique across the file: a Title constant such as `KETTLE_TITLE` is saved by one test at most, other saves take `uniqueTitle()` or `uniqueProblemTitle()`, and a deliberate clash is built from the earlier Title (`holder.title.toUpperCase()`).
- A spec that compares a whole record with `toEqual` builds the expected value with a helper that fills the fields the case leaves out with their defaults (`buildContribution`), so a new field changes one helper, not every spec.

## Naming and files

- A name tells a reader what the thing is or does without opening its definition. Someone who has never seen the code should be able to guess it from the name alone.
- Function and method names start with a verb and say what they do: `getSecret` or `createSecret`, not `secret`. Vague verbs that hide the action (`handle`, `process`, `manage`, `do`, `run`) are wrong on their own; name what actually happens (`rejectExpiredSession`, not `handleSession`). Framework hooks whose names are fixed (`ngOnInit`, Fastify's `onRequest`) are exempt.
- Variables, properties and types are nouns that name their content (`expiredSessions`, not `list` or `data`).
- A module-level constant with a fixed literal value is named in `SCREAMING_SNAKE_CASE` and exported under that name (`MCP_SCOPE`, `SESSION_COOKIE_NAME`). Values built at runtime (Zod schemas, Drizzle tables, generated keys) stay camelCase.
- Every constant in production code has one owner, and everyone else imports it, so a value is typed out once. Its file stands next to its owner; there is no constants folder. Spec files are exempt: a spec may write a test value inline, even one another spec or a test helper also writes.
- A test value is named after the role it plays in the tests and the thing it belongs to (`KETTLE_STATEMENT`, `REWORDED_KETTLE_ASSUMPTION`, `KETTLE_REFUTING_NOTE`), not after the words of its text (`WHO_SHARES`).
- A file is named after its one export in kebab-case: `createAccounts` lives in `create-accounts.ts`. A suffix says what it holds, and the export carries it too: `not-logged-in.error.ts` → `NotLoggedInError`, `me.routes.ts` → `meRoutes`, `whoami.tool.ts` → `whoamiTool`, `auth.guard.ts` → `authGuard`. Only a table's export goes without: `accounts.table.ts` → `accounts`. A type derived directly from the export, such as `z.infer<typeof accountSchema>`, may sit beside it.
- A backend feature's `index.ts` re-exports its public interface and defines nothing. It is the only barrel file.
- A function's options type stays unexported in the function's file. A caller that needs it writes `Parameters<typeof buildApp>[1]`.

## Types

- In production code, parse untyped data, such as a library's untyped bag or `JSON.parse` output, with a Zod schema instead of casting it: a wrong assumption should fail loudly, not slip through.
- A cast that can't be avoided gets an `eslint-disable-next-line` comment saying why.

## Comments

Keep comments to a minimum. A comment must earn its existence: it may only say what neither the code nor its tests can express, such as a non-obvious _why_, an external constraint, or a workaround with its reason. When reviewing, ask whether the comment deserves to exist at all, not whether it is acceptable.

- Never comment _what_ the code does. Rename or restructure the code instead.
- Never commit commented-out code.
- Write TSDoc only on a module's public interface, and only where the signature and its name leave something unsaid.
