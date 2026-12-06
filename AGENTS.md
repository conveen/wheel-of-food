# AGENTS.md

Guidance for AI coding agents (and humans) working in this repository.

## What this repo is

"Wheel of Food" is a small web app that helps a user pick a restaurant by spinning
an animated wheel. Restaurants can be filtered by location, cuisine, meal type, and
price before spinning. There is a companion Cloudflare Worker that periodically syncs
the master restaurant list from a OneDrive-hosted CSV into the JSON file the frontend
consumes.

The repo has three top-level areas:

```
client/                    Vue 3 SPA (the actual "Wheel of Food" app)
backend/restaurant-sync-agent/  Cloudflare Worker that syncs restaurant data
deploy/terraform/          Terraform for Cloudflare infra (R2 buckets, per-env)
build-support/             Shared shell helpers + Dockerfile for a "build container"
```

License: Apache 2.0 (see `client/LICENSE`). Copyright holder: Conveen.

## Tech stack

**Client** (`client/`)
- Vue 3 (`<script setup>` SFCs) + TypeScript
- Pinia for state management
- Vite for dev server/build; Vitest (+ jsdom, c8 coverage) for unit tests
- Bootstrap 4 (CSS only) + jQuery — pulled in for Bootstrap's JS-dependent widgets
- GSAP for the wheel-spin animation
- Axios to fetch the static restaurant JSON at runtime
- ESLint + Prettier for lint/format (see note below — being migrated to Biome)
- Deploys as static assets to a Cloudflare R2 bucket (see `run-publish` in `client/run.sh`)

**Backend** (`backend/restaurant-sync-agent/`)
- Cloudflare Worker, TypeScript, deployed with Wrangler
- No runtime dependencies (pure Workers APIs + `fetch`); `papaparse` types only used for CSV parsing helpers
- Triggered on a cron schedule (`wrangler.toml` `[env.*.triggers]`) — hourly in dev, every 4h in staging, daily in prod
- Talks to the Microsoft Graph API (client-credentials OAuth) to read a CSV file from OneDrive, converts it to JSON, and PUTs it into an R2 bucket
- ESLint + Prettier for lint/format (not in scope for the Biome migration — client only)

**Infra** (`deploy/terraform/`, `build-support/`)
- Terraform, one directory per environment: `dev/`, `staging/`, `prod/`
- `build-support/` holds a Dockerfile and shared bash functions (`shell/common/*.sh`,
  `shell/run/config.sh`) sourced by every `run.sh` in the repo. It defines a
  "build container" image used for reproducible local/CI command execution.

## `run.sh` — the command entrypoint pattern

Every buildable directory (`/`, `client/`, `backend/restaurant-sync-agent/`,
`deploy/terraform/`) has its own `run.sh`. They all share the same shape, sourced from
`build-support/shell/`:

```
./run.sh [-l|--local | -c|--container] <subcommand> [args...]
```

- `--container` (often the default) runs the subcommand inside the Docker "build
  container" for reproducibility; `--local` (`-l`) runs it directly on the host.
  CI (`run-ci.yml`) runs in container mode too, so it uses the same image as local runs;
  the image is published by `build-container.yml`. Node comes from the hardcoded version in
  `build-support/docker/install-nodejs.sh`, which must be changed together with `.tool-versions`.
- Each `run.sh` prints its own subcommands via `-h`/`--help`. Notable ones:

`client/run.sh`:
| subcommand | what it does |
|---|---|
| `dev` | `vite --host 0.0.0.0` — local dev server |
| `check` | `vue-tsc --noEmit` type-check |
| `fmt` / `fmt-check` | Prettier format / check |
| `lint` | ESLint (`--fix`) |
| `test` | Vitest unit tests w/ coverage |
| `build` (default) | runs check → fmt-check → lint → test, then `vite build` |
| `preview` | serve the production build locally |
| `publish [dev\|staging\|prod]` | build, strip `dist/data/` (test fixtures), sync `dist/` to the environment's R2 bucket via the S3-compatible API |
| `update-deps` | `npm update` |

`backend/restaurant-sync-agent/run.sh`:
| subcommand | what it does |
|---|---|
| `dev` | `wrangler dev --env dev --test-scheduled` |
| `check` | `tsc --noEmit` |
| `fmt` / `fmt-check` | Prettier format / check |
| `lint` | ESLint (`--fix`) — **not** wired into `build` (commented out; see Known Quirks) |
| `test` | **not implemented** — logs an error but does not fail (see Known Quirks) |
| `build` (default) | `wrangler deploy --dry-run --outdir dist/` (after check/fmt-check/test) |
| `publish [dev\|staging\|prod]` | build, then `wrangler deploy --env <env>` |

The root `run.sh` only exposes container-management commands (`build-base`,
`push-base`, `exec`, `shell`) used to build/push the shared build-container image.

## Data model (client)

Restaurant data is a static JSON file fetched at runtime from
`/data/restaurants/latest/restaurants.json` (see `client/src/components/WheelOfFood.vue`).
In production this file is produced by the backend sync worker; locally/in CI it's
expected to be dropped into `client/public/data/` (gitignored — see `.gitignore`).

Key types, all in `client/src/stores/filterStore.ts`:

- **`Restaurant`** — one restaurant at one neighborhood location: name, cuisine,
  `mealTypes[]`, `price` (`DollarSigns` enum, `$`–`$$$$`), `labels[]`, and location
  fields (`country`/`state`/`city`/`neighborhood` + optional `websiteLink`/`reservationLink`).
- **`RestaurantGroup`** — a class that collapses all `Restaurant` rows sharing the
  same `(country, state, city, name)` into one wheel entry (its `locations[]` holds
  the per-neighborhood links). This exists so a chain with many locations in one city
  doesn't dominate the wheel's odds, and so same-named restaurants in different cities
  don't collide. `uid` is `"<country>-<state>-<city>-<name>"`.
- **Filters** live in `useFilterStore` (Pinia): `cuisine` (single value), `locations`
  (a `Set` of city- or neighborhood-level term strings), `mealTypes` (`Set<MealType>`),
  `prices` (`Set<DollarSigns>`). `applyFilters()` re-derives `filteredRestaurantGroups`
  from the raw `restaurants[]` any time a filter setter/clearer runs.
- **`useRestaurantGroupQueueStore`** — a fixed-size (default 5) MRU queue of recently
  spun `RestaurantGroup`s, shown in the sidebar; re-selecting a queued item bumps it to
  the front instead of duplicating it.
- **`useColorPaletteStore`** — central place for the (currently static) color theme
  used by the app shell, filter menu, nav, and wheel segments.

## Spinning wheel (client)

`client/src/components/spinningWheel/` implements a `<canvas>`-based wheel from
scratch (no charting/wheel library):
- `spinningWheel.ts` — top-level `SpinningWheel` class; owns canvas sizing
  (including a "responsive" resize mode), overall draw loop, and composes the pieces
  below.
- `segment.ts` — draws individual wedge segments (fill, text, optional image).
- `pin.ts` / `pins.ts` — decorative pins around the wheel's rim.
- `pointerGuide.ts` — the stationary pointer that indicates the winning segment.
- `animation.ts` — GSAP-driven spin-to-stop animation and easing.
- `utils.ts` — shared math/geometry helpers.
- `SpinningWheel.vue` — Vue wrapper that mounts the canvas, wires filtered
  `RestaurantGroup`s from `filterStore` into wheel segments, and pushes the winning
  selection into `restaurantGroupQueueStore`.

Tests under `client/test/components/spinningWheel/` are split into `*.test.ts` (unit)
and `*.integ.test.ts` (integration, generally exercising the canvas drawing via
`canvasCtxMock.ts`).

## Typeahead (client)

`client/src/components/typeahead/` is a small from-scratch typeahead/autocomplete
(`engine.ts` for matching logic, `controller.ts` for wiring it to an `<input>`,
`SearchWithTypeahead.vue` for the component) used by the location filter.

## Backend sync flow

`backend/restaurant-sync-agent/src/worker.ts` is the Worker entrypoint. On its cron
trigger it:
1. Gets an OAuth token from Microsoft's identity platform via client-credentials flow
   (`graphApi.getAccessToken`).
2. Resolves the target user's OneDrive drive ID, then the file metadata (incl. a
   temporary download URL) for the restaurants CSV (`graphApi.getDriveForUserPrincipal`,
   `graphApi.getDriveFileByPathFromRoot`).
3. Streams and parses that CSV into JSON (`csv.convertRemoteCsvToJson`), applying
   `transformCsvValue` to trim whitespace and split `mealTypes`/`labels` on commas
   into arrays.
4. Uploads the resulting JSON to the environment's R2 bucket
   (`env.CODE_STORAGE_BUCKET`, path `env.RESTAURANT_DATA_BUCKET_PATH`) — this is the
   same JSON path the client fetches at runtime.

Per-environment config (Azure AD app IDs, OneDrive path, R2 bucket names, cron
schedule) lives in `backend/restaurant-sync-agent/wrangler.toml` under
`[env.dev]`/`[env.staging]`/`[env.prod]`. Secrets (`AZURE_CLIENT_SECRET`) are not in
`wrangler.toml` and must be set with `wrangler secret put`.

## CI / dependency automation

- `.github/dependabot.yml` — weekly dependency update PRs for: the build-container
  Dockerfile, GitHub Actions, `client/` npm deps, `backend/restaurant-sync-agent/`
  npm deps, and the Terraform providers.
- `.github/workflows/` — CI (build/lint/test) and Dependabot auto-merge workflows.
  See individual workflow files for current triggers/jobs.

## Known quirks worth knowing before "fixing" something

- **Backend `test` is a stub.** `run-test` in `backend/restaurant-sync-agent/run.sh`
  just logs an error string and returns success (0) — it does not run any tests, and
  `vitest` is not even a devDependency despite the `test:unit` script existing in
  `package.json`. `run-build`'s call to `run-test` therefore always "passes."
- **Backend `lint` is disabled in `build`.** `run-lint` is commented out inside
  `run-build` in the same file; lint issues are not currently CI-gated for the backend.
- **Client `public/data/` is gitignored.** The restaurant JSON the app fetches at
  runtime isn't checked in; local dev/tests rely on a fixture being placed there (or
  mocked) — check `client/test/` and CI workflow steps for how that's supplied.
- **Bootstrap's JS is loaded by a side-effect import in one component only.**
  `main.ts` imports just Bootstrap's CSS; Bootstrap 4's JS (which attaches
  `$.fn.modal`) comes from `import "bootstrap"` in `SpinningWheel.vue`.
  `RestaurantQueue.vue` also calls `$(...).modal("show")` but never imports Bootstrap
  itself, so it only works because `SpinningWheel.vue` is bundled. Also,
  `package.json` pins `bootstrap@^4` but `@types/bootstrap@^5`, so the types describe a
  different major version than the runtime.
- **`RestaurantGroup.fromRestaurants` mutates its input** via `Array.prototype.shift()`
  on the caller's array.
