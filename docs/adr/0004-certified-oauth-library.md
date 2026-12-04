# The OAuth authorization server is oidc-provider, not our own code

The backend has to be an OAuth authorization server for MCP clients (ADR-0002): dynamic client registration, PKCE, refresh token rotation, revocation, resource indicators and the discovery metadata. We use `oidc-provider`, an OpenID-certified implementation, mounted inside the Fastify process, and write only the glue around it: a storage adapter on our SQLite database, the login step that delegates to the upstream provider or reuses the web session, and the consent step. A mistake in this code would let a stranger read and write the collection, and the classic OAuth bugs (loose redirect URI matching, reusable codes, skippable PKCE, replayable refresh tokens) are easy to write and hard to spot in review.

## Considered Options

- **Our own implementation in the auth module**: less to learn and storage fully in our hands, but all of the protocol's security rests on our code.
- **The MCP TypeScript SDK's authorization router**: built for Express, not Fastify.

## Consequences

`oidc-provider` is built on Koa, so it runs as a raw Node handler inside Fastify, and its routes and cookies follow its own conventions rather than ours. It needs a cookie signing secret in the instance's config.
