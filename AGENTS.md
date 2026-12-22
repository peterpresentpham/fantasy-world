# Project

A procedural fantasy map generator: a deterministic, layered world-generation engine that runs in the browser. Stack: Next.js 16.2.4 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, Zustand (persist), `d3-delaunay`.

Follow Next.js 16 conventions only, never those of versions before 15. The docs for the installed version are in `node_modules/next/dist/docs/`. The generation pipeline and its layers are described in `documents/architecture.md`.

# Where code goes

| Folder                        | Contents                                                                                                                                         |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `app/`                        | Routing and metadata only. `page.tsx` renders a view from `src/views/` and holds no logic.                                                       |
| `src/views/[PageName]/`       | Page compositions and layout orchestration.                                                                                                      |
| `src/components/`             | Reusable UI components, grouped in subfolders. `ui/` holds the shadcn primitives.                                                                |
| `src/services/`               | All non-hook logic, by domain: `terrain`, `hydrology`, `geopolitics`, `lore`, `culture`, `daily`, `rendering`, `logistics`, `pipeline`, `utils`. |
| `src/configs/`                | Constants, defaults, tuning values (`map/`), and UI texts (`i18n/`).                                                                             |
| `src/hooks/`                  | Custom React hooks.                                                                                                                              |
| `src/store/`, `src/contexts/` | Zustand stores and React contexts.                                                                                                               |
| `src/types/`                  | Every type used by more than one file.                                                                                                           |
| `src/styles/`                 | Global CSS.                                                                                                                                      |
| `documents/`                  | Architecture and generation docs.                                                                                                                |

# Code rules

- **Components:** each `.tsx` file exports exactly one default component. The shadcn primitives in `src/components/ui/` are the exception. Props are typed as `TProps`. Never write a wrapper that only forwards props.
- **File length:** at most 200 lines. Above that, move parts into sub-components, hooks, services or utils. Only these may be longer, as long as they keep one responsibility: page views, services and generators, a large feature component that cannot reasonably be split (such as a canvas renderer), and files of closely related constants or types.
- **Types:** every `type` and `interface` name starts with `T`. Shared types go in `src/types/`: `global.ts` by default, or a file per domain (`lore.ts`, `culture.ts`, `i18n.ts`). Never define shared types inside components or services.
- **Constants:** tuning numbers and thresholds go in `src/configs/`, with a short comment on what they mean. Do not write them inline in logic.
- **Styling:** Tailwind utility classes, on the standard scale (`p-4`, `gap-2`). Use arbitrary values (`p-[17px]`) only when nothing standard fits.

# World generation

- All world-generation randomness goes through `createSeededRandom()` from `src/services/utils/math.ts`. Never use `Math.random()` there.
- The same seed must always give the same world. When changing generation code, keep the order of random draws, so existing worlds keep their borders, names and history, unless the change is meant to alter them.
- If a change alters generated numbers on purpose, the inline snapshots in `src/services/runMapGeneration.test.ts` must be updated, with the user's approval to run tests (see below).

# Texts and docs

- Every text on screen comes from `useI18n()`. Add each key to both `src/configs/i18n/en.ts` and `src/configs/i18n/vi.ts`, with the same keys and list lengths. Never hard-code UI text.
- When behaviour changes, update `documents/` (usually `architecture.md`) and, for features users see, `README.md`.

# Checks and tests

- Before reporting work as done, it must pass `npm run typecheck`, `npm run eslint` and `prettier --check`, and `npm run build` after larger changes. These may run without asking.
- **Never run tests on your own:** `npm test`, `npm run test:full`, `npm run test:e2e`, `vitest`, `playwright test`, `npm run bench:map`, including a single file or case. Ask the user every time; one approval does not cover the next run.
- What to ask for: after generation changes, `npm test` (and `npm run test:full` for large ones); after UI changes, `npm run test:e2e`.
- Writing and updating tests is fine. Reports go to `test-reports/` (gitignored).

# Commits

When the user asks for a commit and says nothing else about it:

- Stage **all** changes and put them in **one single commit**.
- Keep the message short: **at most 3 short sentences in total**, counting the subject line.
- **Never create or switch branches on your own** (`git switch`, `git checkout <branch>`, `git branch`). Ask the user first. Without their confirmation, commit on the current branch, even when that is `main`.
