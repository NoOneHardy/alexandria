import type {Building} from '@alexandria/common/building-schema'
import {InstancedMesh, Matrix4, MeshBasicMaterial} from 'three'
import type {BuildingInstances} from '../models/building-instances'
import {buildBuildingModel} from '../scene/build-building-model'

export function placeTestBuildings(buildings: Building[]): BuildingInstances[] {
  const forms = [...new Set(buildings.map(({form}) => form))]
  return forms.flatMap((form) => {
    const ofForm = buildings.filter((building) => building.form === form)
    return [...buildBuildingModel(form).values()].map((geometry) => {
      const mesh = new InstancedMesh(
        geometry,
        new MeshBasicMaterial(),
        ofForm.length
      )
      ofForm.forEach(({position}, index) => {
        mesh.setMatrixAt(
          index,
          new Matrix4().makeTranslation(position.x, 0, position.z)
        )
      })
      mesh.updateMatrixWorld()
      return {mesh, buildings: ofForm}
    })
  })
}
