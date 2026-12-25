# Brief: Log in and connect an Agent

- **Audience:** the people the owner lets in, mostly the owner. Strangers can reach the login page too.
- **Main task:** get into Alexandria, or let an Agent in, and know what you're agreeing to.
- **Questions, ranked:**
  1. Who wants access, and what may it do?
  2. Why am I here, and what do I do now?
  3. It didn't work: why, and what next?
- **Pattern of use:** rare, one item at a time, nothing to compare.
- **Mode:** Extend. The look comes from [DESIGN.md](../../../DESIGN.md) and the earlier runs, the last of them [Problems](../problems/record.md).
- **Main device:** desktop-first. Login gets equal care on the phone.
- **Included:** login with its reasons and failures, "Not allowed", login for a waiting Agent, consent, waiting, after the decision, an expired request and a broken request.
- **Not included:** using another Account, revoking a Grant, and the login page for tests.
- **Content:** English UI with the terms of `GLOSSARY.md` and invented data. Among it are an Agent without a name, a very long name, one that calls itself "Claude" but returns to a strange address, and one that returns to the person's own device.
- **Limits:**
  - The backend may send more information for the screens, but its core logic stays.
  - No real Ideas and no counts before someone is logged in.
  - Agent names are shown as unverified.
  - It can be built with the app's own controls, in light and dark mode.
  - It is accessible by keyboard and screen reader.
- **Success:**
  - Before connecting, you can name the Agent, the return address, the Account and what the Agent may change, without scrolling on the desktop.
  - A strange return address gets noticed.
  - Every failure says what happened and offers a next step.
  - No screen ends in raw JSON or endless waiting.
