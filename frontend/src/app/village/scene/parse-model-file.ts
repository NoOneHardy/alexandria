import type {Group} from 'three'
import {
  GLTFLoader,
  type GLTFLoaderPlugin,
  type GLTFParser
} from 'three/addons/loaders/GLTFLoader.js'

interface GltfContent {
  scene?: number
  scenes?: unknown[]
  nodes?: {camera?: number; extensions?: Record<string, unknown>}[]
  animations?: unknown[]
  cameras?: unknown[]
}

export async function parseModelFile(file: ArrayBuffer): Promise<Group> {
  const loader = new GLTFLoader().register(leaveOutUnshownContent)
  // The second argument is where the files a model refers to are, but
  // everything it needs is inside its own.
  return (await loader.parseAsync(file, '')).scene
}

// The loader would build all of it, however much there is. Lights would shine
// on the other Buildings too, and enough of them break every material.
function leaveOutUnshownContent(parser: GLTFParser): GLTFLoaderPlugin {
  return {
    name: 'ALEXANDRIA_shown_content',
    beforeRoot() {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- the backend has validated the file against the glTF schema
      const gltf: GltfContent = parser.json
      const shownScene = gltf.scene ?? 0
      deleteUserData(gltf, parser.extensions)
      gltf.scenes = (gltf.scenes ?? []).slice(shownScene, shownScene + 1)
      gltf.scene = 0
      gltf.animations = []
      gltf.cameras = []
      for (const node of gltf.nodes ?? []) {
        delete node.camera
        delete node.extensions?.['KHR_lights_punctual']
      }
      return null
    }
  }
}

// The loader keeps `extras` and the extensions it doesn't know, and copies them
// again for every node and every Building.
function deleteUserData(
  value: unknown,
  knownExtensions: Record<string, unknown>
): void {
  if (typeof value !== 'object' || value === null) return
  if ('extras' in value) delete value.extras
  if (
    'extensions' in value &&
    typeof value.extensions === 'object' &&
    value.extensions !== null
  ) {
    for (const name of Object.keys(value.extensions)) {
      if (!(name in knownExtensions)) {
        Reflect.deleteProperty(value.extensions, name)
      }
    }
  }
  for (const part of Object.values(value)) deleteUserData(part, knownExtensions)
}
