# Architecture

## Layout

| Path                          | Role                                                                                                                          |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `app/`                        | Routing and metadata only; `page.tsx` renders a view                                                                          |
| `src/views/HomeView/`         | The single page: map canvas, 3D view, layout                                                                                  |
| `src/components/`             | UI: `MapToolbar`, `AdvancedSettings`, `CellDetailPanel`, `MapViewControls`, `IntroHero`, `GenerationProgress`, `ui/` (shadcn) |
| `src/services/`               | All domain logic, grouped by domain (below)                                                                                   |
| `src/configs/`                | Constants and tuning values                                                                                                   |
| `src/store/`, `src/contexts/` | Zustand stores and the map context                                                                                            |
| `src/hooks/`                  | React hooks (canvas, overlay, viewport, hotkeys, 3D)                                                                          |
| `src/types/`                  | Shared types, all prefixed `T`                                                                                                |
| `e2e/`                        | Playwright tests                                                                                                              |

`src/services/`: `terrain/` (mesh, elevation, landforms, biomes), `hydrology/` (climate, rivers, lakes), `geopolitics/` (population, nations, provinces, ethnic, capitals), `pipeline/` (orchestrator, worker, cache), `rendering/` (canvas, 3D scene), `lore/` (rulers, ruins, history), `daily/` (world of the day and its games), `logistics/` (routing, nation roads), `utils/` (math, graph, geometry, viewport, hotkeys).

## Generation pipeline

`MapGenerator.generate(overrides, onStage?)` in `services/pipeline/MapGenerator.ts` runs five stages. Each stage takes the previous stage's `TDelaunayMesh` and returns a new one.

1. **Mesh** (`terrain/mesh.ts`)
2. **Topography** (`terrain/buildTopography.ts`)
3. **Hydrology** (`hydrology/index.ts`)
4. **Population** (`geopolitics/population.ts`)
5. **Geopolitics** (`geopolitics/index.ts`)

`onStage` reports the stage that is starting; the UI shows it in `GenerationProgress`.

### Determinism

All randomness goes through `createSeededRandom(seed)` (`services/utils/math.ts`, FNV-1a hash plus LCG). Never call `Math.random()` in generation code, and never shuffle with `sort(() => random() - 0.5)`: a random comparator is not a valid order, and Chrome's Maglev JIT sorted it differently from the interpreter, so the same seed gave different worlds (found through a flaky reload test). Use `shuffleSeeded` (`services/utils/math.ts`); `determinismGuard.test.ts` checks both rules. Loops and sort comparators have fixed tie-breaks, so the same seed and config give an identical world.

### Worker and cache

- Generation runs in a Web Worker: `mapGenerator.worker.ts`, spoken to through `generationClient.ts` and the message types in `workerProtocol.ts`. The worker posts stage progress and the result. `d3-delaunay` objects cannot be cloned, so the main thread rebuilds them from the returned points.
- `CacheManager` caches results and intermediate stages, so changing only the nation count does not re-run terrain and hydrology. The generator reuses the last mesh when seed and size are unchanged.
- `createGeneratorState()` gives tests their own cache.

### Terrain painting

`paintTerrain()` in `map.context.tsx` changes cell elevation and landform directly (logic in `terrain/paint.ts` and `terrainPainter.ts`). Painted overrides are injected into the next generation so hydrology and climate react to them, and are lost when the seed changes.

## State

| Store                                      | Holds                                                                                    | Persisted       |
| ------------------------------------------ | ---------------------------------------------------------------------------------------- | --------------- |
| `mapExplorerStore`                         | Generation config, display settings, hover cell                                          | yes (versioned) |
| `uiStore`                                  | Advanced-settings tab, detail panel selection, toolbar position and collapse, intro flag | partly          |
| `viewportStore`                            | Zoom and pan, frame size                                                                 | no              |
| `historyStore`                             | Timeline open, year on screen, playing                                                   | no              |
| `dailyStore`                               | World of the day while it is open, today's results, streak                               | results, streak |
| `generationStore`                          | Current generation stage                                                                 | no              |
| `terrainEditorStore`, `logisticsGameStore` | Paint tool, route tool                                                                   | no              |

Use `useShallow` or single-field selectors. Persisted stores bump `version` and migrate when the shape changes.

## Rendering

- **2D**: three stacked canvases: `#map-base-canvas` (the whole map, drawn by `rendering/canvas/` from `useMapCanvas`; the PNG export and the minimap copy it), `#map-detail-canvas` (a sharp copy of the visible part, `useMapDetailCanvas`) and an overlay for hover and the selected region (`useMapOverlay`). Layers are toggled by `displaySettings`. How a frame is built:
  - `rendering/regions.ts` joins the cell edges between two regions into long lines and smooths them. Coast, nations and ethnic groups share the same lines, so fills never leave a gap. `canvas/geometry.ts` turns them into `Path2D`s.
  - `rendering/terrainRaster.ts` blends cell colours between neighbouring cell centres into a 1200×760 picture (slope light and, on terrain views only, a light seeded noise), which is then cut along the smooth coast.
  - `canvas/tint.ts` lays the nation or ethnic colour over a greyed terrain. Its strength comes from `rendering/borderFade.ts`: strongest at a border or coast, fading inwards.
  - Outlines, pictures and masks are cached per list of land cells, which is rebuilt after every terrain stroke.
- **Zoom and pan**: a CSS `translate` and `scale` on the layer that holds both canvases (`MapCanvasStage`), math in `services/utils/viewport.ts`, input in `useMapViewport`. Hit testing uses `getBoundingClientRect`, so it stays correct under the transform. While the view moves the pictures are only scaled; once it rests, `renderTopDown` draws the visible part again at screen resolution into the detail canvas. Lines and text grow slower than the map, and roads, towns, villages and river names appear at the zoom levels in `configs/map/viewport.ts`.
- **Map styles**: `configs/map/mapStyles.ts` holds the colours of the `modern` and the hand-drawn `antique` style; the choice is `uiStore.mapStyle`. New visitors start with `antique`; saved state without the field means `modern`. `canvas/antique.ts` draws the ink parts (sea lines, symbols, compass, frame), `mapSymbols.ts` decides where symbols, towns and villages go, and `labelCurve.ts` fits the arc a nation's name runs along. Only the flat map has styles.
- **Isometric and 3D**: isometric is a projection of the same cells. 3D (`ThreeMapView`, loaded with `next/dynamic`) is a y-up three.js scene: `threeTerrain.ts` builds one smooth surface in which neighbouring cells share their corners, and `rendering/three/` adds the sea, the sunset sky and the clouds. The sea surface is at height 0. Touch devices and machines with few cores get `SCENE_QUALITY.low` (no mirror, smaller shadows, 30 fps). With reduced motion nothing moves by itself. Nothing is drawn while the tab is hidden.
- **Hover**: pointer moves are coalesced to one lookup per animation frame with `delaunay.find(x, y)`.

## Lore and history

`services/lore/` reads the finished world and never changes it, so old seeds and links stay valid. `createWorldLore(mesh, seed)` gives each nation a ruler, a faith (from its terrain), a rival (the neighbour with the longest common border) and the ruins on its land. `history.ts` stores, per cell, who owned it from which year on. It is built so that the present year gives exactly today's borders; `lore.test.ts` checks that. `createPastMesh` turns a year into a mesh, which `useMapCanvas` draws like any other. Clicks and hover are off while the past is on screen.

## Daily challenge

`services/daily/` derives one world per UTC day from a config fixed in `configs/map/daily.ts`. It must not follow `DEFAULT_CONFIG`, or players on different versions would get different worlds. Any change to the generator changes the daily worlds too. While the challenge is open, `MapProvider` generates `dailyStore.world` instead of the player's own settings, which are never written. Cities, towns, roads and cell facts are hidden because they would give the answers away. There is no server: results and the streak are kept in the browser, and a result is shared as text with a `/?daily` link.

## UI

- `MapToolbar` is a floating, draggable, collapsible bar: seed, topography, view presets (`configs/map/viewPresets.ts`), layers, 2D/Iso/3D, route, history, daily challenge, edit terrain, advanced settings, map style and theme.
- `AdvancedSettings` expands under the toolbar with seven tabs: Generation, Display, Nations, Ethnic, Edit Terrain, Export, Palette.
- `CellDetailPanel` is a side panel (a drawer below 1024px) showing nation or ethnic statistics. Its layout uses container queries so it follows the panel width.
- `MapLegend` explains the colours of the active view (built by `services/utils/legend.ts` from what is on the map). `IntroHero` introduces the app on the first visit.
- The world is shareable: `services/utils/worldUrl.ts` turns the seed and non-default settings into a query string (`?seed=…&topo=…&sea=…&nations=…&cells=…&climate=…`), `useWorldUrlSync` keeps the address bar current, and `mapExplorerStore` reads the link at load; settings the link leaves out go back to their defaults, so everyone sees the same world. A first-time visitor with no link gets a random seed. The toolbar can copy the link and download the map as a PNG.
- Shortcuts are defined in `services/utils/hotkeys.ts` and wired by `useMapHotkeys`.
- Colours come from theme tokens in `src/styles/globals.css`; avoid raw Tailwind palette colours.

## Tests

- `vitest`: unit tests next to the code, plus `pipelineInvariants.test.ts` (properties every generated world must satisfy; `FANTASY_TEST_PROFILE=full` sweeps seeds and presets) and `pipeline/stages.test.ts`.
- `playwright` (`e2e/`): runs against a production build, desktop and mobile projects.
- CI (`.github/workflows/ci.yml`) runs only `npm run test:unit` (the pure unit tests under `src/services/utils`). Typecheck, lint, build, generation snapshots and e2e are run locally.
- Per the project rules, tests are run only after the maintainer agrees.
