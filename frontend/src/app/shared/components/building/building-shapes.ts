import type {BuildingForm} from '@alexandria/common/building-form-schema'
import type {BuildingShape} from '../../models/building-shape'

// A later shape lies over an earlier one.
export const BUILDING_SHAPES: {
  viewBox: string
  forms: Record<BuildingForm, readonly BuildingShape[]>
  boards: BuildingShape
  ground: BuildingShape
} = {
  viewBox: '0 0 120 114',
  forms: {
    // Bottom left, bottom right, top: the order in which capturing lays them.
    brick: [
      {
        part: 'wall',
        path: 'M36 98h21a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-21a2 2 0 0 1 -2 -2v-8a2 2 0 0 1 2 -2z'
      },
      {
        part: 'wall',
        path: 'M64 98h21a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-21a2 2 0 0 1 -2 -2v-8a2 2 0 0 1 2 -2z'
      },
      {
        part: 'wall',
        path: 'M50 83h21a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-21a2 2 0 0 1 -2 -2v-8a2 2 0 0 1 2 -2z'
      }
    ],
    'construction-site': [
      {
        part: 'line',
        path: 'M88 110V22M70 28h42M88 14l-18 14M88 14l24 14M74 28v18M70 46h8v6h-8z'
      },
      {part: 'wall', path: 'M14 110V86h10v12h34V80h10v30z'},
      {part: 'line', path: 'M14 78h54M20 98V70M41 98V70M62 80V70'}
    ],
    hut: [
      {part: 'roof', path: 'M30 76 60 52l30 24z'},
      {part: 'wall', path: 'M36 76h48v34H36z'},
      {part: 'door', path: 'M62 88h12v22H62z'},
      {
        part: 'window',
        path: 'M45 84h8a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-8a1 1 0 0 1 -1 -1v-8a1 1 0 0 1 1 -1z'
      }
    ],
    house: [
      {part: 'roof', path: 'M78 32h8v18h-8zM22 58 34 36h52l12 22z'},
      {part: 'wall', path: 'M28 58h64v52H28z'},
      {
        part: 'window',
        path: 'M37 66h8a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-8a1 1 0 0 1 -1 -1v-10a1 1 0 0 1 1 -1zM56 66h8a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-8a1 1 0 0 1 -1 -1v-10a1 1 0 0 1 1 -1zM75 66h8a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-8a1 1 0 0 1 -1 -1v-10a1 1 0 0 1 1 -1zM37 88h8a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-8a1 1 0 0 1 -1 -1v-10a1 1 0 0 1 1 -1zM75 88h8a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-8a1 1 0 0 1 -1 -1v-10a1 1 0 0 1 1 -1z'
      },
      {part: 'door', path: 'M54 88h12v22H54z'}
    ],
    mansion: [
      {
        part: 'roof',
        path: 'M38 22h6v16h-6zM76 22h6v16h-6zM32 52 60 26l28 26zM6 66l16-14h14v14zM114 66 98 52H84v14z'
      },
      {part: 'wall', path: 'M10 66h100v44H10z'},
      {part: 'wall', path: 'M36 52h48v58H36z'},
      {
        part: 'window',
        path: 'M19 72h7a1 1 0 0 1 1 1v9a1 1 0 0 1 -1 1h-7a1 1 0 0 1 -1 -1v-9a1 1 0 0 1 1 -1zM93 72h7a1 1 0 0 1 1 1v9a1 1 0 0 1 -1 1h-7a1 1 0 0 1 -1 -1v-9a1 1 0 0 1 1 -1zM19 91h7a1 1 0 0 1 1 1v9a1 1 0 0 1 -1 1h-7a1 1 0 0 1 -1 -1v-9a1 1 0 0 1 1 -1zM93 91h7a1 1 0 0 1 1 1v9a1 1 0 0 1 -1 1h-7a1 1 0 0 1 -1 -1v-9a1 1 0 0 1 1 -1zM44 58h7a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-7a1 1 0 0 1 -1 -1v-8a1 1 0 0 1 1 -1zM56.5 58h7a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-7a1 1 0 0 1 -1 -1v-8a1 1 0 0 1 1 -1zM69 58h7a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-7a1 1 0 0 1 -1 -1v-8a1 1 0 0 1 1 -1z'
      },
      {part: 'trim', path: 'M42 82 60 73l18 9zM44 82h4v28h-4zM72 82h4v28h-4z'},
      {part: 'door', path: 'M54 88h12v22H54z'}
    ],
    supermarket: [
      {part: 'trim', path: 'M8 66h104v8H8z'},
      {part: 'wall', path: 'M12 74h96v36H12z'},
      {part: 'roof', path: 'M12 84h96v5H12zM28 58h16v8H28z'},
      {
        part: 'window',
        path: 'M19 93h9a1 1 0 0 1 1 1v11a1 1 0 0 1 -1 1h-9a1 1 0 0 1 -1 -1v-11a1 1 0 0 1 1 -1zM33 93h9a1 1 0 0 1 1 1v11a1 1 0 0 1 -1 1h-9a1 1 0 0 1 -1 -1v-11a1 1 0 0 1 1 -1zM75 93h9a1 1 0 0 1 1 1v11a1 1 0 0 1 -1 1h-9a1 1 0 0 1 -1 -1v-11a1 1 0 0 1 1 -1zM89 93h9a1 1 0 0 1 1 1v11a1 1 0 0 1 -1 1h-9a1 1 0 0 1 -1 -1v-11a1 1 0 0 1 1 -1z'
      },
      {part: 'door', path: 'M50 92h18v18H50z'}
    ],
    skyscraper: [
      {part: 'line', path: 'M60 18V4'},
      {part: 'wall', path: 'M46 18h28v16H46zM40 34h40v76H40z'},
      {part: 'roof', path: 'M43 32h34v3H43z'},
      {
        part: 'window',
        path: 'M51 23h5a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1zM64 23h5a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1zM47 41h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM57.5 41h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM68 41h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM47 53h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM57.5 53h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM68 53h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM47 65h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM57.5 65h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM68 65h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM47 77h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM57.5 77h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM68 77h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1z'
      },
      {part: 'door', path: 'M52 94h16v16H52z'}
    ],
    'tower-complex': [
      {part: 'line', path: 'M52 12V2'},
      {part: 'wall', path: 'M38 12h28v98H38zM70 42h24v68H70zM14 60h20v50H14z'},
      {
        part: 'window',
        path: 'M44 20h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM55 20h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM44 32h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM55 32h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM44 44h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM55 44h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM44 56h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM55 56h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM44 68h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM55 68h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM44 80h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM55 80h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM76 50h4a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM85 50h4a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM76 62h4a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM85 62h4a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM76 74h4a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM85 74h4a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM76 86h4a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM85 86h4a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM19 68h3a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-3a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM27 68h3a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-3a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM19 80h3a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-3a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM27 80h3a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-3a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1z'
      },
      {part: 'trim', path: 'M8 100h104v10H8z'},
      {part: 'door', path: 'M46 95h12v15H46z'}
    ],
    scenery: [
      {part: 'trunk', path: 'M56 78h8v32h-8z'},
      {
        part: 'foliage',
        path: 'M36 50a24 24 0 1 0 48 0a24 24 0 1 0 -48 0zM26 66a16 16 0 1 0 32 0a16 16 0 1 0 -32 0zM62 66a16 16 0 1 0 32 0a16 16 0 1 0 -32 0z'
      }
    ]
  },
  boards: {
    part: 'board',
    path: 'M36 104 76 70l8 9-40 34zM36 79l8-9 40 34-8 9z'
  },
  ground: {part: 'ground', path: 'M2 111h116'}
}
