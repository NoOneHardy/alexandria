// What a model may take in the browser. A file of 1 MiB whose vertices, nodes
// and images are all its own stays below these numbers; one that repeats or
// only declares them can ask for gigabytes.
export const MODEL_LIMITS = {
  accessorElements: 1_000_000,
  instances: 10_000,
  nodesAndPrimitives: 2000,
  joints: 10_000,
  imagePixels: 2048 * 2048,
  bufferViewBytes: 16 * 1024 * 1024
} as const
