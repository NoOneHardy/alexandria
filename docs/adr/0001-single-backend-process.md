# One backend process serves both the web API and MCP

Alexandria ships as separate images for the reverse proxy, the frontend and the backend. We deliberately did not split the backend into a web API service and an MCP service. SQLite is a single file that one process should own, including its migrations. Adding or reading an idea is the same use case whether it comes from the UI or an agent, so both are thin adapters over the same feature modules in one process. Splitting the backend would mean sharing that code as a library, deploying it twice and coordinating two writers to one database, with no independent scaling or failure isolation worth having for a single-user app.

## Consequences

The backend's feature modules keep clear public interfaces, so a later split stays possible if a reason for it ever appears.
