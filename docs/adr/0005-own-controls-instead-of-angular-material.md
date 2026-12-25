# Own controls instead of Angular Material

The app's buttons, fields, menus, dialogs, sheets and messages are our own: native elements styled by the theme, with small shared components or directives where behaviour is needed. Angular Material was a placeholder that gave the app some structure before it had a design. Since then every screen has a prototype the maintainer chose, and the screens built with Material didn't look like them: taller fields with the label inside, Material's selects, heavier button text. The CDK has no look of its own and stays for focus, overlays, dialogs, live announcements and copying.

## Considered Options

- **Material with its styles overridden**: keeps its tested keyboard and screen reader behaviour, but its look returns wherever an override is missing, and each update can bring new parts to override. The app had drifted from its prototypes in exactly this way.
- **Another component library**: brings a look of its own to work against as well.

## Consequences

Material tested the keyboard and screen reader behaviour of its controls. For our own controls we have to do that ourselves: Playwright flows cover opening, moving through and closing a menu with the keyboard, keeping the focus in a dialog and returning it, and errors that a screen reader is told about. Selects, checkboxes and radio buttons are the browser's own, so they look slightly different from browser to browser.

Material leaves the app screen by screen. Until the last one is done, both kinds of control stand side by side, and lint keeps Material out of every file that doesn't use it yet.
