declare module 'gltf-validator' {
  export function validateBytes(
    data: Uint8Array,
    options: {format: 'glb'; maxIssues: number; writeTimestamp: boolean}
  ): Promise<unknown>
}
