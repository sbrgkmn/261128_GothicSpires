# Gothic Spires

Standalone architectural form study migrated from the approved Cathedral3D recursive cascading roof implementation on 2026-11-28.

## Run locally

Requires Python 3; Node.js 20+ is required for geometry tests.

```sh
python -m http.server 8082 --bind 127.0.0.1
```

Open http://localhost:8082/ . Alternatively run `npm start`.
No npm installation or build is needed. The browser loads Three.js 0.166.1 and OrbitControls from jsDelivr, so the 3D viewer requires internet access.

## Study

- Measured Rhino seed E/C sequence, followed by procedural cascading roof pairs.
- Shared descending levels and outward continuation of boundary edges.
- Independent alternating spire development with fixed attachment boundaries.
- 3, 4, 5 and 6 sided arrangements, 12 variations, plan drawings, step charts and an orbit viewer.
- Symmetry-aware diagonals, simultaneous splits and locally oriented spire relief.

The geometry is an open roof surface, without a base cap. It is an experimental architectural massing study, not construction geometry.

## Validation

```sh
npm test
```

Checks include triangle validity, manifold edges and fixed vertices in recursive roof stages, distinct variations, and reflected/rotated triangulation at every E/C stage across the 12 presets. These checks do not prove absence of all self-intersections.

## Main files

- `index.html`: standalone interface.
- `test2-recursive-app.js`: controls, variations and drawings.
- `test2-recursive.mjs`: geometry orchestration.
- `test2-parametric-growth.mjs`: cascading E/C and downward continuation.
- `test2-spires.mjs`: isolated spire development.
- `tower-sequence.mjs`: alternating tower rule source.
- `seq-engine.mjs` and `test2-rules.json`: measured seed sequence.
- `test2-radial.mjs`: radial assembly.
- `test2-viewer.js`: orbit viewer.

Original filenames are retained to preserve provenance and simplify comparison with the source study. The original Cathedral3D repository remains separate and unchanged by this migration.
