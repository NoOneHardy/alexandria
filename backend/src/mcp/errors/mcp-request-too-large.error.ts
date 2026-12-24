export class McpRequestTooLargeError extends Error {
  override name = 'McpRequestTooLargeError'
  statusCode = 413

  constructor(requestLimit: string, buildingSetLimit: string) {
    super(
      `A request to /mcp may have at most ${requestLimit}, and a Custom Building Set at most ${buildingSetLimit} before its encoding`
    )
  }
}
