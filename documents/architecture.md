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
4. **Population** (`geopolitics/population.ts`): a settlement score per cell, relative to the busiest cell. It is not a number of people.
5. **Geopolitics** (`geopolitics/index.ts`, then `geopolitics/demography.ts`): nations, provinces, peoples and capitals are placed on the settlement scores. Only then does `buildDemography` turn the scores into people.

### Population

- The map has a scale: `KM_PER_UNIT = 2.5` (`configs/map/demography.ts`), so the default map is about 3,000 × 1,900 km and `cellAreaKm2` gives each cell its area.
- People in the countryside = density × area. The density comes from `RURAL_DENSITY` per biome (pre-industrial figures: settled plain 45 per km², steppe 3, hot desert 0.4), times `LANDFORM_DENSITY`, a river (×2.5; a desert river is an oasis of at least 30 per km²), a nearby river or lake (×1.5), the climate and the nation's `populationMultiplier`. Each factor is applied once.
- Cities are the capitals, trade hubs and settlement peaks. Each one takes the land within `reachKm` (80 km) and houses 10% of the people there, more for a capital, a hub or a harbour or river site, up to 450,000.
- Economy keeps its output per person from the score stage.
- Since people are counted after the borders, a change to these figures never moves a border; a change to the settlement score does.
- A default world holds some 20–50 million people, and big fertile nations hold over 10 million. The population view colours cells on a log scale.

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

`services/lore/` reads the finished world and never changes it, so old seeds and links stay valid. `createWorldLore(mesh, seed)` gives each nation a ruler, a faith (from its terrain), a rival (the neighbour with the longest common border) and the ruins on its land. `history.ts` stores, per cell, who owned it from which year on. It is built so that the present year gives exactly today's borders; `lore.test.ts` checks that. An old realm never leaves empty land behind: it breaks into the nations that hold its land today. The provinces farthest from its capital break away first, and the nation that holds the capital today takes the rest in the year the realm falls. `createPastMesh` turns a year into a mesh, which `useMapCanvas` draws like any other. Clicks and hover are off while the past is on screen.

People change through history too (`lore/populationHistory.ts`). `createPopulationTrend` gives every cell a year of settlement and a list of shocks; `getPopulationFactors` turns a year into the share of today's people each cell had. Land nobody holds has scattered tribes (12% of today); settled land grows along a smooth S curve. A fallen realm loses people when its first province breaks away, by the cause of its fall (`TLostRealm.cause`: famine 30%, plague 40% and 15% in the lands around it, civil war 20%, a river changing its bed 15% plus 40% on the river, mutiny 10%) and recovers over 110 years. A war costs 15% on the front, back in 40 years. The trend is divided by its value in the present year, so the present always has today's people. `createPastMesh` scales population and economy; the population view stays available in a past year and keeps today's colour scale, and the timeline shows the world population over the years (`PopulationChart`).

### Culture

`services/culture/` adds faiths and knowledge on top of the history and its people (`createWorldCulture`, called from `createWorldLore`; its events join the history as kinds `religion` and `invention`). It steps through history every `CULTURE_STEP` (10) years; figures are in `configs/map/culture.ts`.

- **Folk beliefs** (`folk.ts`): every people keeps one of the beliefs of the land it lives on (sea, mountain, desert, forest, cold, plain), picked by seed. They never spread. A nation's card shows the belief of its largest people.
- **Religions** (`religion.ts`): a faith is founded only in the seat of a realm or nation with at least 150,000 people within 40 km, between the years 150 and 850, far from other holy cities. Its kind follows the folk belief of the city. Each step, faiths walk from cell to cell: a crowded neighbour converts more easily, mountains and deserts slow them, a faith held by the court spreads faster in its realm and holds out against others. The number of passes per step comes from a speed in km per year, so the detail of the map does not change how far a faith gets. A faith holding 18% of the land for 200 years splits at a far seat (a schism). When the seat of a realm takes a new faith, the court converts. Per cell, `religionChanges` stores which faith it follows from which year.
- **Technology** (`technology.ts`): every owner has six fields (agriculture, metallurgy, navigation, architecture, writing, military) at levels 0–5. A step adds `rate × log(people) × fit of the land × (1 − level/5)` (collective learning: more people, towns and trade learn faster), plus a share of a neighbour's lead. A realm under 150,000 people forgets a little; losing 15% of its people in a step costs a quarter of a level. A nation born from a realm keeps 80% of what that realm knew. The first owner to reach a level makes an invention event. The era is the average level.
- **What the land holds** (`capacity.ts`): people through history are the trend of `populationHistory.ts` times the capacity of the land in that year over its capacity today, so today stays exactly as `buildDemography` made it. Capacity grows 15% per level of agriculture; land away from the owner's home island holds 40% with no ships and 20% more per level of navigation (at most 120%); a city of today grows from a quarter to its full size in the 150 years after its nation is founded; the seat of a lost realm holds three times its people while the realm stands and empties in the 60 years after the fall. The simulation uses the capacity under the knowledge of the step before, so more people learn faster and better farming feeds more people. `getPeopleFactors` gives the share of today's people per cell in any year; the past map, the timeline chart and the nation's population chart all use it.
- **Detail of the map**: the founding reach is in km, and coastal cells are weighted by the square root of the cell size (finer maps have relatively fewer coastal cells). Coarse maps still learn somewhat faster (Early Middle Ages at 4000 cells where 15000 cells reach the Iron Age), mostly because a city cell there holds more farmland that counts as town.
- **Map views**: religion, folk belief and technology are view presets. `createCultureMesh` (`cultureMesh.ts`) turns faiths, beliefs or eras into regions in `ethnicId`, and `useMapCanvas` draws them with the peoples' tint, borders and names. Eras, and the levels of one field (picked in the legend, `uiStore.techField`), carry a fixed colour from light to dark (`TEthnic.color`, read by `getEthnicColor`). The religion map marks each holy city with a sun in the colour of its faith. They work in a past year too. The legend builds the same mesh (`useCultureLegendMesh`).
- Faiths do not yet cause wars, and knowledge does not yet decide them.

## Daily challenge

`services/daily/` derives one world per UTC day from a config fixed in `configs/map/daily.ts`. It must not follow `DEFAULT_CONFIG`, or players on different versions would get different worlds. Any change to the generator changes the daily worlds too. While the challenge is open, `MapProvider` generates `dailyStore.world` instead of the player's own settings, which are never written. Cities, towns, roads and cell facts are hidden because they would give the answers away. There is no server: results and the streak are kept in the browser, and a result is shared as text with a `/?daily` link.

## Languages

The interface and the generated lore are in English and Vietnamese.

- Texts live in `src/configs/i18n/en.ts` and `vi.ts`. The English object defines the shape (`TMessages` in `src/types/i18n.ts`), so a text missing in Vietnamese, or a word list of a different length, is a type error. Slots are written `{name}` and filled with `fill()` from `services/utils/i18n.ts`; numbers go through `formatNumber` (1,234 / 1.234).
- Components read texts with `useI18n()`. The server renders English, and the saved language takes over right after hydration (`useSyncExternalStore` with an English server snapshot).
- `uiStore.locale` is the visitor's choice (`chosenLocale`, persisted), else the browser's first language. A script in `app/layout.tsx` sets `<html lang>` and `data-locale` before the first paint, and `useDocumentLocale` keeps them current.
- The usual fonts have no Vietnamese letters. With `data-locale='vi'`, `globals.css` swaps in Be Vietnam Pro, EB Garamond (headings and map lettering) and JetBrains Mono; they are not preloaded, so English pages never load them. `useMapFont` loads the map font again when the language changes.
- Generated words: lore lists and sentences are in `lore` of the texts, picked by the same seeded draws in every language, so the language changes the words and never the story. River names stay as generated (`Glen-3 stream`) and are turned into `Glen Stream` or `Suối Glen` when drawn. Names of nations, peoples and places are invented words and are not translated.
- Tests and the e2e suite run in English.

## UI

- `MapToolbar` is a floating, draggable, collapsible bar: seed, topography, view presets (`configs/map/viewPresets.ts`), layers, 2D/Iso/3D, route, history, daily challenge, edit terrain, advanced settings, map style and theme.
- `AdvancedSettings` expands under the toolbar with seven tabs: Generation, Display, Nations, Ethnic, Edit Terrain, Export, Palette.
- `CellDetailPanel` is a side panel (a drawer below 1024px) showing nation or ethnic statistics. Its layout uses container queries so it follows the panel width.
- `MapLegend` explains the colours of the active view (built by `services/utils/legend.ts` from what is on the map). `IntroHero` introduces the app on the first visit. A browser with no saved world (`map-explorer` in localStorage) gets a random seed once; after that the saved seed is kept on every visit, and only a share link (`?seed=`) replaces it.
- The world is shareable: `services/utils/worldUrl.ts` turns the seed and non-default settings into a query string (`?seed=…&topo=…&sea=…&nations=…&cells=…&climate=…`), `useWorldUrlSync` keeps the address bar current, and `mapExplorerStore` reads the link at load; settings the link leaves out go back to their defaults, so everyone sees the same world. A first-time visitor with no link gets a random seed. The toolbar can copy the link and download the map as a PNG.
- Shortcuts are defined in `services/utils/hotkeys.ts` and wired by `useMapHotkeys`.
- Colours come from theme tokens in `src/styles/globals.css`; avoid raw Tailwind palette colours.

## Tests

- `vitest`: unit tests next to the code, plus `pipelineInvariants.test.ts` (properties every generated world must satisfy; `FANTASY_TEST_PROFILE=full` sweeps seeds and presets) and `pipeline/stages.test.ts`.
- `playwright` (`e2e/`): runs against a production build, desktop and mobile projects.
- CI (`.github/workflows/ci.yml`) runs only `npm run test:unit` (the pure unit tests under `src/services/utils`). Typecheck, lint, build, generation snapshots and e2e are run locally.
- Per the project rules, tests are run only after the maintainer agrees.
