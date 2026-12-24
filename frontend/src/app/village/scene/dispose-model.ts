import {
  InstancedMesh,
  Line,
  Mesh,
  type Object3D,
  Points,
  SkinnedMesh,
  Texture
} from 'three'

// Frees what the graphics card holds of the model. three.js uploads it again
// if a copy of the model is drawn later.
export function disposeModel(model: Object3D): void {
  model.traverse((part) => {
    if (!isDrawn(part)) return
    part.geometry.dispose()
    for (const material of [part.material].flat()) {
      for (const value of Object.values(material)) {
        if (value instanceof Texture) value.dispose()
      }
      material.dispose()
    }
    if (part instanceof InstancedMesh) part.dispose()
    if (part instanceof SkinnedMesh) part.skeleton.dispose()
  })
}

function isDrawn(part: Object3D): part is Mesh | Line | Points {
  return part instanceof Mesh || part instanceof Line || part instanceof Points
}
