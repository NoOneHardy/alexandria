# The backend is its own OAuth authorization server, delegating login upstream

MCP clients such as Claude.ai expect to register themselves with the OAuth authorization server automatically (dynamic client registration), and GitHub OAuth apps don't support that. So Alexandria's backend acts as the authorization server for MCP clients and issues its own access tokens, while the actual login is delegated to an upstream identity provider. The web UI uses the same upstream login and gets an HTTP-only session cookie, so the frontend never holds tokens. Access is limited to an allow list of upstream account IDs set in the instance's environment: numeric GitHub user IDs, because usernames can be renamed and then claimed by someone else. Every allowed account shares the instance's one collection of ideas.

## Considered Options

- **Static bearer token for MCP**: simplest, but Claude.ai connectors can't use it.
- **A bundled identity provider in Compose** (e.g. Pocket ID): rejected because the plan is to use an externally hosted identity provider, not one that ships with Alexandria.

## Consequences

Upstream login sits behind a pluggable provider seam. GitHub is the only implementation for the MVP; a generic OIDC provider gets added when the external identity provider exists. The authorization server itself is a certified library rather than our own code ([ADR-0004](0004-certified-oauth-library.md)).
