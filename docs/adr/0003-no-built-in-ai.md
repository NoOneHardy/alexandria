# Alexandria never calls an AI model itself

Alexandria is meant to be used together with AI, but the backend does not call any AI model. Typing ideas, adding Questions and Assumptions, making Proposals, merging Ideas and handing in custom building models are all done by agents that the user connects over MCP. Alexandria only stores what they send and enforces the domain rules. This avoids API keys, per-use costs, a model provider dependency and a second place where AI behaviour has to be tuned. The user picks and pays for their own agent, and any agent that speaks MCP can do the work.

## Consequences

An Idea entered through the web UI gets no AI help until an agent looks at it. Everything an agent should do on its own, such as adding Questions when it saves an Idea, has to be asked for in the MCP tools' descriptions and inputs, because nothing on the server will do it.
