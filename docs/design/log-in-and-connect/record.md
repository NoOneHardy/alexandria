# Record: Log in and connect an Agent

The approved goals are in [brief.md](brief.md), the design is in [prototype.html](prototype.html), and the rules every screen shares are in [DESIGN.md](../../../DESIGN.md). It extends the look of the earlier runs, the last of them [Problems](../problems/record.md).

## Why this one won

Three prototypes with the same content and look were compared:

- **A, the road:** the Agent's address is a sign on a road that leads past the Account into the Village.
- **B, what changes (chosen):** who is asking and the decision on the left, what the Agent may change on the right, shown on Buildings.
- **C, the building sign:** everything on one sign at the edge of the Village.

The user's words: "I prefer option B. It structures the data in the connect page a lot better than A and C, because in A it shifts everything to the right. And in C, I see the vision. I like the vision, but I just can't feel the vision." Nothing was borrowed from A or C.

## Decisions along the way

- **Login before GitHub:** a person who isn't logged in and connects an Agent sees the login page first, with the reason. Today they land at GitHub without a word about Alexandria.
- **Buttons:** "Connect …" and "Don't connect" instead of "Allow" and "Deny". An Agent whose name is missing or longer than 24 characters becomes "Connect this Agent".
- **What an Agent can do is said in full,** including that graduating is final. The current page only says "read and add".
- **The name is the Agent's own claim.** The address is what can be checked, so its main domain is bold. If the name doesn't fit it, a warning stands above the buttons. It never blocks.
- **An address that fits the name isn't confirmed by that.** The page then says "Check that you know this address".
- **"Access stays, and you won't be asked again"** is all the page says about ending a Grant, because the app has no screen for that.
- **"Not let in" leads back to the login page,** not to "Log in with another account": GitHub may log the same account in again. Asking GitHub for its account picker is a separate feature.
- **Two proposed shared rules were not approved** and are only choices of these screens: the layout of the consent page, and the closed technical details with a button to copy them.
- **The login page for tests** stays as plain as it is.

## States

| State                      | When it occurs                                                   | What it shows                                                                         |
| -------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| First visit                | Nobody is logged in                                              | Who can log in, and "Log in with GitHub"                                              |
| Logged out automatically   | The session ran out                                              | The reason. Logging in leads back to where the person was                             |
| Just logged out            | "Log out" was pressed                                            | "You're logged out."                                                                  |
| An Agent is waiting        | An Agent asks and nobody is logged in                            | The name it calls itself, and its address. In rust if the two don't fit               |
| Cancelled at GitHub        | The person cancels                                               | A neutral line. An Agent keeps waiting                                                |
| Login failed               | Over 10 minutes, another browser, or GitHub can't be reached     | The reason, and "Try again with GitHub"                                               |
| Login and request ran out  | The login for a waiting Agent takes over 10 minutes              | Both have run out, naming the Agent. Log in, then start again from the Agent          |
| Not let in                 | The account isn't on the allow list                              | The GitHub name and user ID, "Copy ID", and the way back                              |
| Opening                    | The Connect Request is being fetched                             | "Just a moment …", after 3 seconds "This takes longer than usual …"                   |
| Not reached                | Alexandria doesn't answer                                        | Nothing has been connected, and "Try again"                                           |
| Consent                    | A Connect Request is open                                        | Who asks, from where, as which Account, what it can do and what stays with the person |
| Name and address don't fit | No word of the name is in the main domain                        | The warning above the buttons                                                         |
| No name                    | The Agent registered without one                                 | "Connect an Agent without a name?" and a warning                                      |
| Very long name             | The name has more than 40 characters                             | The whole name in a smaller heading                                                   |
| Sending the answer         | A button was pressed                                             | "Connecting …". Both buttons are dimmed and do nothing                                |
| Answer not sent            | The connection fails                                             | The reason above the buttons, which work again                                        |
| Ran out while deciding     | Over 10 minutes on the consent page                              | The Agent's name, and that nothing was connected                                      |
| No longer open             | An old address, or another browser                               | How long a request lasts, and "Open Alexandria"                                       |
| Already answered           | The page is opened again after the answer                        | What was answered                                                                     |
| Already connected          | A Grant already covers the request                               | "… is already connected", then back to the Agent                                      |
| Going back                 | The answer was sent                                              | Where the browser is going. If it takes long, "Continue to …" and "Open Alexandria"   |
| Tab left open              | The Agent is an app with a link of its own, so the browser stays | What was decided, "Open … again", and that the tab can be closed                      |
| Unknown Agent              | The Agent's registration is gone                                 | What to do in the Agent, "Copy details" and "Open Alexandria"                         |
| Wrong return address       | The Agent asks for an address it didn't register                 | The address as text, never as a link, and the same buttons                            |

These can't occur: an empty list and a search without a result, because there are no lists. A change by someone else only shows as "Already answered" or "No longer open".

## Controls

| Control               | What it does                                                                 | When it fails or is undone                      |
| --------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------- |
| Log in with GitHub    | Goes to GitHub, then to the waiting Agent or to where the person was         | Back on the login page with the reason          |
| Connect …             | Gives the Grant and goes back to the Agent                                   | The page stays and the answer can be sent again |
| Don't connect         | Refuses and goes back to the Agent                                           | The same. The Agent can ask again               |
| Copy ID, Copy details | Copies, and says "Copied" for two seconds                                    | "Couldn't copy". The text can be selected       |
| Technical details     | Opens the error, its description, the return address, the Agent and the time |                                                 |
| Try again             | Fetches the Connect Request again                                            | The same page                                   |
| Open … again          | Calls the app's link again                                                   | Start again from the Agent                      |
| Open Alexandria       | Opens the app, or the login page                                             |                                                 |

## Open findings

Independent reviewers did three detailed reviews. The first two each led to a round of fixes. The third found two more Major points, which were fixed too, and the same reviewer retested them: nothing Blocking or Major is left. All three reviewers reported that some of the user's remarks were visible to them, so they weren't fully independent. The last two changes, the words "this device" for local Agents and the size of a very long name, were only tested by their author.

**Still open, all Minor**

1. An address that contains the Agent's name, such as `claude-login.example`, gets the same quiet line as the real one. See "For the implementer".
2. The page for a request that is no longer open names two possible causes, because the backend can't tell them apart.
3. Nothing explains the colors of the Buildings, and the Merge could be read as tearing down two Buildings. Both follow `DESIGN.md`. On the phone, the drawing of the Merge is smaller than the others.
4. On a tall phone, the summary above the buttons repeats the list right above it.

**Where it differs from `DESIGN.md`**

- The consent page has two columns and no street of Buildings, unlike the rule for screens outside the app.
- The login page can show two messages at once: a waiting Agent and a failed login.
- A very long Agent name is set in 21 px on the desktop too, so the buttons stay on the screen.
- The warning beside the buttons has no link, because the address it is about stands right above it.

**Unverified:** a real phone, a real screen reader, and the real redirects of GitHub and of Agents.

## Departures from the prototype

| Screen                       | Part                                           | Measure | Prototype    | App               | Where      | Why                                                                                                     |
| ---------------------------- | ---------------------------------------------- | ------- | ------------ | ----------------- | ---------- | ------------------------------------------------------------------------------------------------------- |
| not-let-in                   | "… is not connected yet."                      | shown   | yes          | no                | everywhere | The page isn't told about a waiting Agent                                                               |
| consent-doubted              | Name of more than 24 characters in the warning | wording | the name “…” | this Agent’s name | everywhere | The name stands in the title, and the buttons stay on the screen                                        |
| login-both-ran-out           | Message without the Agent's name               | wording | “Claude”     | the Agent’s       | everywhere | Decided in #588: only the tab that showed the Agent waiting still knows its name                        |
| connect-answer-saved         | "Your answer is saved"                         | shown   | no           | yes               | everywhere | The answer reached Alexandria, but the way back to the Agent didn't open                                |
| connect-tab-left-open        | Link that no longer works                      | shown   | no           | yes               | everywhere | After 60 seconds the page says to start again from the Agent, and "Open … again" goes                   |
| connect-other-broken-request | Broken request, other kind                     | shown   | no           | yes               | everywhere | An error that is neither an unknown Agent nor a wrong return address gets a text and details of its own |
| connect-nothing-known        | Broken request, forgotten                      | shown   | no           | yes               | everywhere | The page opened again later still says that nothing has been connected                                  |

A very long name together with a warning, which the prototype never shows, stands tighter on the desktop (12, 14 and 8 px instead of 20, 20 and 14 px), so that both buttons stay on the screen.

## For the implementer

This Prototype shows look and behavior; its code is throwaway.

These need more information from the backend, but no change to who gets in:

- **Failed logins** answer with JSON today (`backend/src/auth/routes/auth.routes.ts`). They have to redirect to the login page with a reason and keep `returnTo`. Send a fixed code, never text from the address.
- **The login page for a waiting Agent** needs the Agent's name and address while the prompt is still `login`. Today `GET /connect/:uid/api/interaction` sends them only for `consent`.
- **"Not let in"** needs the GitHub name and user ID. Take them from the login itself. In the address of the page anyone could change them.
- **Consent** needs the Account's name, which `GET /api/me` has, and whether the return address is a website, this device or an app's own link. `redirectHost` alone can't tell them apart.
- **Broken requests** use the default page of `oidc-provider`. Its `renderError` can show this one. Escape every value, since they come from the Agent, and leave out codes and tokens.
- An Agent that fails before it opens the browser, such as while registering, can't be shown. It stays in the server log.

Also:

- Finding the main domain with the last two parts of the address is only an example and is wrong for addresses such as `example.co.uk`. Use the Public Suffix List.
- Whether a name fits an address is only a hint, since anyone can register `claude-login.example`. The line that the name is unchecked always stays, and so does "Check that you know this address" when there is no warning. A list of well-known Agents with their addresses would catch more, but has to be kept up to date.
- An answer that failed to send isn't an expired request. Today both show "Connect Request not found".
- The authorization code in an app's link lasts 60 seconds. After that, "Open … again" can't finish connecting, and the page has to say to start again from the Agent.
- The buttons refer to the warning, the address and the summary with `aria-describedby`, and stand after the permissions in the document.
- On the phone the bar with the buttons sticks only while it takes up less than 40% of the height.
- The e2e tests use "Allow" and "Deny", and expect GitHub right after an Agent's request.
