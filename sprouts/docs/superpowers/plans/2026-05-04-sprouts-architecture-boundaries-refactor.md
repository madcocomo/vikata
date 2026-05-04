# Sprouts Architecture Boundaries Refactor Implementation Plan

> **Execution model:** This plan is designed for a single continuous executor. Start it with `/run-plan docs/superpowers/plans/2026-05-04-sprouts-architecture-boundaries-refactor.md` after approval. The runner creates task branches for the touched repo(s), keeps status in `.pi/runs/...`, and only stops early for explicit stop conditions.

**Goal:** Refactor the Sprouts mini program into isolated `rules`, `rendering`, and `interaction` modules, with explicit public entrypoints, a unified `GameSession` gameplay contract, and tests that lock dependency direction and module boundaries.

**Architecture:** Keep current game behavior, but move the code behind three stable module facades: `src/rules` for pure game logic, `src/rendering` for board presentation and input capture, and `src/interaction` for local AI and online room orchestration. `src/app` becomes the only wiring layer, while cloud functions consume `src/rules` plus shared `src/interaction/contracts` so client/server interaction semantics stay aligned.

**Tech Stack:** uni-app, Vue 3, TypeScript, Pinia (app layer only), Vitest, CloudBase cloud functions, esbuild.

**Repo Scope:** Single repo/subproject: `/Users/wuke/code/vikata/sprouts`

---

## Scope Check

This refactor spans several tightly coupled concerns, but they all converge on one boundary goal: isolate pure rules, presentation, and player/server interaction. Keep this as one continuous plan because the gates are sequentially dependent: public boundaries first, then rules extraction, then rendering, then interaction/session, then app wiring and cleanup.

## File Structure / Responsibility Map

### Project and tooling files
- Modify: `package.json` — add targeted scripts for architecture, contract, and integration test slices.
- Modify: `tsconfig.json` — remove the legacy `@core` path once migration is complete; keep `@` as the only general alias.
- Modify: `vite.config.ts` — stop advertising `@core`; keep aliases aligned with final source layout.
- Modify: `vitest.config.ts` — add targeted include coverage for new `tests/architecture`, `tests/contracts`, and `tests/integration` files.

### App / composition layer
- Create: `src/app/stores/player.ts` — app-only player profile store.
- Create: `src/app/stores/session.ts` — app-only holder for the active `GameSession`, current snapshot, and subscription lifecycle.
- Create: `src/app/composables/useBoardDraft.ts` — page-local draft/error state for `BoardCanvas`.
- Create: `src/app/pages/home/index.vue` — app-layer home page that only imports `@/interaction` public APIs.
- Create: `src/app/pages/room/index.vue` — app-layer room page that only imports `@/interaction` and `@/rendering` public APIs.
- Create: `src/app/pages/game/index.vue` — app-layer game page that binds `GameSession` snapshots to rendering props.
- Modify: `src/pages.json` — point page routes to `src/app/pages/*` if uni-app accepts nested page paths; otherwise keep `src/pages/*` as thin host wrappers that only render/import app pages.
- Modify: `src/main.ts` — register Pinia stores from `src/app/stores` only.
- Modify: `src/App.vue` — keep lifecycle shell only; no gameplay logic.

### Rules module
- Create: `src/rules/index.ts` — public rules facade; the only external import target for game logic.
- Create: `src/rules/models.ts` — pure game-domain types moved out of `src/core/models.ts`.
- Create: `src/rules/constants.ts` — board and geometry constants moved out of `src/core/constants.ts`.
- Create: `src/rules/initialState.ts` — fixed opening state factory.
- Create: `src/rules/geometry/math.ts`
- Create: `src/rules/geometry/polyline.ts`
- Create: `src/rules/geometry/intersections.ts`
- Create: `src/rules/geometry/collision.ts`
- Create: `src/rules/geometry/grid.ts`
- Create: `src/rules/engine/degree.ts`
- Create: `src/rules/engine/validation.ts`
- Create: `src/rules/engine/applyMove.ts`
- Create: `src/rules/engine/availability.ts`
- Create: `src/rules/engine/result.ts`
- Create: `src/rules/engine/facade.ts` — implements `sproutsRules` from the internal engine files.
- Delete after migration: `src/core/constants.ts`, `src/core/geometry/*`, `src/core/index.ts`, `src/core/initialState.ts`, `src/core/models.ts`, `src/core/rules/*`.
- Move later in interaction gate: `src/core/ai/*`.

### Rendering module
- Create: `src/rendering/index.ts` — public rendering facade.
- Create: `src/rendering/scene/types.ts` — rendering-only scene/view-model types.
- Create: `src/rendering/scene/buildBoardScene.ts` — maps `GameState` + UI state to a render scene.
- Create: `src/rendering/input/boardMapping.ts` — current board coordinate helpers moved from `src/utils/boardCanvas.ts`.
- Create: `src/rendering/input/draftController.ts` — pure draft capture/finish helpers extracted from `BoardCanvas.vue`.
- Create: `src/rendering/components/BoardCanvas.vue` — store-free board component.
- Create: `src/rendering/components/DebugOverlay.vue`
- Create: `src/rendering/components/GameResultModal.vue`
- Create: `src/rendering/components/PlayerBadge.vue`
- Delete after migration: `src/components/*`, `src/utils/boardCanvas.ts`.

### Interaction module
- Create: `src/interaction/index.ts` — public interaction facade for app pages.
- Create: `src/interaction/contracts/index.ts` — re-export of public interaction contract types.
- Create: `src/interaction/contracts/session.ts` — `GameSession`, `SessionSnapshot`, `SessionPhase`, `SubmitDraftResult`.
- Create: `src/interaction/contracts/online.ts` — `PlayerProfile`, `RoomDocument`, room DTOs, and shared cloud-function result reasons.
- Create: `src/interaction/ai/candidates.ts`
- Create: `src/interaction/ai/scoring.ts`
- Create: `src/interaction/ai/selectMove.ts`
- Create: `src/interaction/ai/driver.ts` — bounded AI driver that consumes `@/rules`.
- Create: `src/interaction/local/createLocalAiSession.ts`
- Create: `src/interaction/online/cloudInit.ts`
- Create: `src/interaction/online/cloudRoomClient.ts` — wraps CloudBase function calls and room watchers.
- Create: `src/interaction/online/requestWechatProfile.ts`
- Create: `src/interaction/online/sharePath.ts`
- Create: `src/interaction/online/createOnlineRoomSession.ts`
- Delete after migration: `src/services/localGameService.ts`, `src/services/cloudInit.ts`, `src/services/cloudRoomService.ts`, `src/services/authService.ts`, `src/services/shareService.ts`, `src/stores/game.ts`, `src/stores/room.ts`.

### Cloud functions
- Modify: `cloudfunctions/src/createRoom/index.ts` — import game state from `src/rules` and room DTO types from `src/interaction/contracts/online.ts`.
- Modify: `cloudfunctions/src/joinRoom/index.ts`
- Modify: `cloudfunctions/src/startGame/index.ts`
- Modify: `cloudfunctions/src/submitMove/index.ts`
- Modify: `cloudfunctions/src/_shared/roomRepository.ts`
- Keep: `cloudfunctions/src/_shared/context.ts` unless type changes require signature updates.

### Test files
- Create: `tests/architecture/support/importGraph.ts` — simple source scanner for `.ts` and `.vue` import edges.
- Create: `tests/architecture/module-boundaries.test.ts`
- Create: `tests/architecture/public-entrypoints.test.ts`
- Create: `tests/architecture/runtime-isolation.test.ts`
- Create: `tests/contracts/rules-engine.contract.test.ts`
- Create: `tests/contracts/board-scene.contract.test.ts`
- Create: `tests/contracts/board-input.contract.test.ts`
- Create: `tests/contracts/online-protocol.contract.test.ts`
- Create: `tests/contracts/local-ai-session.test.ts`
- Create: `tests/contracts/online-room-session.test.ts`
- Create: `tests/contracts/support/runGameSessionContract.ts`
- Create: `tests/contracts/support/fakeOnlineRoomClient.ts`
- Create: `tests/integration/app-game-page.test.ts`
- Create: `tests/integration/app-room-flow.test.ts`
- Modify: `tests/core/initialState.test.ts`, `tests/core/geometry.math.test.ts`, `tests/core/geometry.polyline.test.ts`, `tests/core/geometry.intersections.test.ts`, `tests/core/rules.validation.test.ts`, `tests/core/rules.applyMove.test.ts`, `tests/core/rules.availability.test.ts`, `tests/core/board-canvas-helpers.test.ts`, `tests/core/ai.test.ts`, `tests/fixtures/gameStates.ts`, `tests/cloudfunctions/submitMove.test.ts` — repoint imports to new modules and keep them as low-level safety nets where still valuable.
- Delete after equivalent coverage exists: `tests/services/localGameService.test.ts`.

### Durable docs
- Modify: `README.md` — replace the old `src/core` / `src/services` / `src/stores` structure notes with the final `src/rules` / `src/rendering` / `src/interaction` / `src/app` structure and the new public boundary rules.

## Global Implementation Constraints

- Work only inside `/Users/wuke/code/vikata/sprouts`.
- Do not read, modify, or reference unrelated subdirectories such as `../connect-link` or `sprouts/not-work`.
- Keep game behavior stable: the goal is architecture isolation, not new gameplay features.
- `src/rules` must stay runtime-free: no Vue, Pinia, uni-app, wx, or CloudBase imports.
- `src/rendering` may depend only on `@/rules` public types/API, never on `@/interaction`.
- `src/app` pages/stores may import only `@/rules`, `@/rendering`, and `@/interaction` public entrypoints, not their internal files.
- Cloud functions must not depend on app or rendering code.
- Prefer adapter shims only when needed to keep a gate green; remove them in the cleanup gate.
- Keep functions small; split helpers instead of growing long multi-purpose files.
- Use TDD at every gate: write failing targeted tests first, confirm failure, implement the smallest change, re-run targeted verification.

---

### Gate 1: Establish public module shells and architecture guardrails

**Goal:**
- Create the target public entrypoints and a lightweight architecture test harness so later gates can lock boundaries incrementally instead of relying on convention.

**Files:**
- Modify: `package.json`
- Modify: `tsconfig.json`
- Modify: `vite.config.ts`
- Modify: `vitest.config.ts`
- Create: `src/rules/index.ts`
- Create: `src/rendering/index.ts`
- Create: `src/interaction/index.ts`
- Create: `src/interaction/contracts/index.ts`
- Create: `tests/architecture/support/importGraph.ts`
- Create: `tests/architecture/module-boundaries.test.ts`
- Create: `tests/architecture/public-entrypoints.test.ts`
- Create: `tests/architecture/runtime-isolation.test.ts`

**Preconditions / Notes:**
- Do not make the architecture tests scan every legacy file on day one. Scope them to the new module directories first, then tighten them as each migration gate lands.
- Prefer a simple local import scanner over adding heavy AST dependencies.
- Add scripts such as `test:architecture`, `test:contracts`, and `test:integration` only if they simplify repeated verification.

**Verification:**
- Run: `npm test -- tests/architecture/module-boundaries.test.ts tests/architecture/public-entrypoints.test.ts tests/architecture/runtime-isolation.test.ts`
- Run: `npm run typecheck`
- Expected: the new entrypoint files exist, the architecture harness works, and the initial rules/runtime isolation assertions pass for the newly created module directories.

**Continue when:**
- `src/rules`, `src/rendering`, and `src/interaction` all have public entrypoints.
- The architecture test harness is in place and green.

**Stop and report when:**
- A heavy parsing dependency seems necessary after one bounded local attempt with a lightweight scanner.
- The build config must change in a way that would break current app compilation before any module migration begins.

- [ ] Step 1: Write failing architecture tests for missing public entrypoints and missing boundary harness behavior.
- [ ] Step 2: Run the targeted tests and confirm the current failure.
- [ ] Step 3: Add the new entrypoints, config updates, and architecture helper implementation.
- [ ] Step 4: Re-run the targeted verification until green.
- [ ] Step 5: Commit a checkpoint if useful.

---

### Gate 2: Extract the pure `rules` module and split room/network types out of game types

**Goal:**
- Move pure game-domain logic from `src/core` into `src/rules`, expose it through `sproutsRules`, and relocate room/player DTO types into `src/interaction/contracts/online.ts` so game rules and player/server interaction stop sharing one catch-all model file.

**Files:**
- Create: `src/rules/models.ts`
- Create: `src/rules/constants.ts`
- Create: `src/rules/initialState.ts`
- Create: `src/rules/geometry/math.ts`
- Create: `src/rules/geometry/polyline.ts`
- Create: `src/rules/geometry/intersections.ts`
- Create: `src/rules/geometry/collision.ts`
- Create: `src/rules/geometry/grid.ts`
- Create: `src/rules/engine/degree.ts`
- Create: `src/rules/engine/validation.ts`
- Create: `src/rules/engine/applyMove.ts`
- Create: `src/rules/engine/availability.ts`
- Create: `src/rules/engine/result.ts`
- Create: `src/rules/engine/facade.ts`
- Modify: `src/rules/index.ts`
- Create: `src/interaction/contracts/online.ts`
- Modify: `src/interaction/contracts/index.ts`
- Modify: `src/components/BoardCanvas.vue`
- Modify: `src/pages/game/index.vue`
- Modify: `src/services/localGameService.ts`
- Modify: `src/services/cloudRoomService.ts`
- Modify: `src/services/authService.ts`
- Modify: `src/stores/game.ts`
- Modify: `src/stores/player.ts`
- Modify: `src/stores/room.ts`
- Modify: `cloudfunctions/src/createRoom/index.ts`
- Modify: `cloudfunctions/src/joinRoom/index.ts`
- Modify: `cloudfunctions/src/startGame/index.ts`
- Modify: `cloudfunctions/src/submitMove/index.ts`
- Modify: `cloudfunctions/src/_shared/roomRepository.ts`
- Create: `tests/contracts/rules-engine.contract.test.ts`
- Modify: `tests/core/initialState.test.ts`
- Modify: `tests/core/geometry.math.test.ts`
- Modify: `tests/core/geometry.polyline.test.ts`
- Modify: `tests/core/geometry.intersections.test.ts`
- Modify: `tests/core/rules.validation.test.ts`
- Modify: `tests/core/rules.applyMove.test.ts`
- Modify: `tests/core/rules.availability.test.ts`
- Modify: `tests/fixtures/gameStates.ts`
- Modify: `tests/cloudfunctions/submitMove.test.ts`
- Delete after migration: `src/core/constants.ts`, `src/core/geometry/*`, `src/core/index.ts`, `src/core/initialState.ts`, `src/core/models.ts`, `src/core/rules/*`
- Keep temporarily: `src/core/ai/*`

**Preconditions / Notes:**
- This gate is about purity and API shape, not AI/session redesign.
- Keep public rule exports intentionally small: `GameState`, `MoveDraft`, `ValidationResult`, `sproutsRules`, and any read-only helpers that rendering truly needs.
- `RoomDocument`, `PlayerProfile`, room status, and cloud DTOs belong in `src/interaction/contracts/online.ts`, not in `src/rules/models.ts`.

**Verification:**
- Run: `npm test -- tests/contracts/rules-engine.contract.test.ts tests/core/initialState.test.ts tests/core/geometry.math.test.ts tests/core/geometry.polyline.test.ts tests/core/geometry.intersections.test.ts tests/core/rules.validation.test.ts tests/core/rules.applyMove.test.ts tests/core/rules.availability.test.ts tests/cloudfunctions/submitMove.test.ts`
- Run: `npm run typecheck`
- Run: `rg "@/core|from '../core|from '../../core|from '../../../src/core" src cloudfunctions/src tests --glob '*.{ts,vue}'`
- Expected: tests are green, typecheck is green, and any remaining `src/core` references are limited to the temporary AI files scheduled for Gate 4.

**Continue when:**
- All pure game logic is available from `@/rules`.
- No non-AI production code imports the deleted parts of `src/core`.
- Room/player/network types are no longer defined in the rules module.

**Stop and report when:**
- Splitting room/network types out of game types implies a persisted schema change rather than a TypeScript/source-only reorganization.
- Preserving current validation or apply-move behavior would require changing approved gameplay semantics.

- [ ] Step 1: Write a failing rules-facade contract test and update at least one existing low-level rules test to point at the future module path.
- [ ] Step 2: Run the targeted tests and confirm the current failure.
- [ ] Step 3: Move the pure rules code into `src/rules`, split online DTO types out, and update imports.
- [ ] Step 4: Re-run the targeted verification and remove the migrated `src/core` files only after consumers are green.
- [ ] Step 5: Commit a checkpoint if useful.

---

### Gate 3: Extract a pure `rendering` module and remove store/session coupling from the board UI

**Goal:**
- Move board rendering and pointer helpers into `src/rendering`, create a stable `buildBoardScene(...)` API, and make `BoardCanvas.vue` a pure props/emit component with no store or session dependency.

**Files:**
- Create: `src/rendering/scene/types.ts`
- Create: `src/rendering/scene/buildBoardScene.ts`
- Create: `src/rendering/input/boardMapping.ts`
- Create: `src/rendering/input/draftController.ts`
- Create: `src/rendering/components/BoardCanvas.vue`
- Create: `src/rendering/components/DebugOverlay.vue`
- Create: `src/rendering/components/GameResultModal.vue`
- Create: `src/rendering/components/PlayerBadge.vue`
- Modify: `src/rendering/index.ts`
- Modify: `src/pages/game/index.vue`
- Modify: `tests/core/board-canvas-helpers.test.ts`
- Create: `tests/contracts/board-scene.contract.test.ts`
- Create: `tests/contracts/board-input.contract.test.ts`
- Delete after migration: `src/components/BoardCanvas.vue`, `src/components/DebugOverlay.vue`, `src/components/GameResultModal.vue`, `src/components/PlayerBadge.vue`, `src/utils/boardCanvas.ts`

**Preconditions / Notes:**
- `BoardCanvas.vue` should only capture a draft and emit `draft-change`, `submit`, and `error` style events. Validation, turn ownership, and remote submission belong outside rendering.
- Keep rendering tests runtime-light by testing `buildBoardScene` and the pure draft/input helpers in Node. Do not add browser-only test tooling unless a bounded issue proves it is necessary.
- `src/rendering` may import only the public `@/rules` API and its own files.

**Verification:**
- Run: `npm test -- tests/contracts/board-scene.contract.test.ts tests/contracts/board-input.contract.test.ts tests/core/board-canvas-helpers.test.ts tests/architecture/module-boundaries.test.ts`
- Run: `npm run typecheck`
- Run: `rg "useGameStore|useRoomStore|from '@/stores'|from '@/interaction'" src/rendering --glob '*.{ts,vue}'`
- Expected: board-scene and input tests pass, the architecture test stays green, and `src/rendering` has no store/session imports.

**Continue when:**
- `buildBoardScene(...)` exists and is used as the public rendering bridge.
- `BoardCanvas.vue` no longer imports Pinia stores or session logic.
- All coordinate/draft helper logic lives under `src/rendering/input`.

**Stop and report when:**
- Maintaining the current draw/retry UX requires session-specific branches inside rendering rather than app/interaction orchestration.

- [ ] Step 1: Write failing rendering contract tests and an architecture assertion that rendering must not import stores or interaction files.
- [ ] Step 2: Run the targeted tests and confirm the current failure.
- [ ] Step 3: Move the presentation/input code into `src/rendering` and strip `BoardCanvas.vue` down to props/emit behavior.
- [ ] Step 4: Re-run the targeted verification until green.
- [ ] Step 5: Commit a checkpoint if useful.

---

### Gate 4: Introduce `GameSession` and move local AI gameplay into `src/interaction`

**Goal:**
- Create the shared gameplay session contract, move AI out of the legacy core, and make local AI play run through a `GameSession` implementation instead of a bespoke local-game service.

**Files:**
- Create: `src/interaction/contracts/session.ts`
- Create: `src/interaction/ai/candidates.ts`
- Create: `src/interaction/ai/scoring.ts`
- Create: `src/interaction/ai/selectMove.ts`
- Create: `src/interaction/ai/driver.ts`
- Create: `src/interaction/local/createLocalAiSession.ts`
- Modify: `src/interaction/index.ts`
- Modify: `src/stores/game.ts` — temporary adapter only if needed to keep current pages green before Gate 6 removes it.
- Modify: `tests/core/ai.test.ts`
- Create: `tests/contracts/support/runGameSessionContract.ts`
- Create: `tests/contracts/local-ai-session.test.ts`
- Delete after migration: `src/core/ai/candidates.ts`, `src/core/ai/scoring.ts`, `src/core/ai/selectMove.ts`, `src/services/localGameService.ts`
- Delete later in Gate 6: `src/stores/game.ts`

**Preconditions / Notes:**
- The `GameSession` contract should stay within the approved shape: `getSnapshot`, `subscribe`, `submitDraft`, `restart`, `dispose`.
- If current pages still need a temporary adapter before app-layer rewiring, keep that adapter thin and clearly marked for deletion in Gate 6.
- AI remains an interaction concern. Do not re-export AI internals from `src/rules`.

**Verification:**
- Run: `npm test -- tests/contracts/local-ai-session.test.ts tests/core/ai.test.ts tests/architecture/module-boundaries.test.ts`
- Run: `npm run typecheck`
- Run: `rg "src/core/ai|localGameService" src tests --glob '*.{ts,vue}'`
- Expected: the local AI session passes the shared session contract suite, AI code lives under `src/interaction`, and only any clearly temporary adapter references remain.

**Continue when:**
- A local AI game can be driven entirely through `GameSession` in tests.
- AI code no longer lives under `src/core`.
- Any remaining compatibility adapter is thin and app-layer only.

**Stop and report when:**
- The approved `GameSession` API is insufficient and would need additional public methods or mutable escape hatches.
- AI move timing/animation requirements force rendering dependencies into the interaction module.

- [ ] Step 1: Write the shared failing session-contract tests and the local-AI-specific failing test.
- [ ] Step 2: Run the targeted tests and confirm the current failure.
- [ ] Step 3: Implement the session contract, move AI into `src/interaction`, and replace the local-game service.
- [ ] Step 4: Re-run the targeted verification and remove the migrated legacy files.
- [ ] Step 5: Commit a checkpoint if useful.

---

### Gate 5: Create the online interaction contracts and online room session, then align cloud functions to the same DTOs

**Goal:**
- Centralize client/server interaction in `src/interaction/online`, add an online `GameSession`, and make the cloud functions compile against the same DTO and reason contracts used by the client.

**Files:**
- Modify: `src/interaction/contracts/online.ts`
- Modify: `src/interaction/contracts/index.ts`
- Create: `src/interaction/online/cloudInit.ts`
- Create: `src/interaction/online/cloudRoomClient.ts`
- Create: `src/interaction/online/requestWechatProfile.ts`
- Create: `src/interaction/online/sharePath.ts`
- Create: `src/interaction/online/createOnlineRoomSession.ts`
- Modify: `src/interaction/index.ts`
- Modify: `cloudfunctions/src/createRoom/index.ts`
- Modify: `cloudfunctions/src/joinRoom/index.ts`
- Modify: `cloudfunctions/src/startGame/index.ts`
- Modify: `cloudfunctions/src/submitMove/index.ts`
- Modify: `cloudfunctions/src/_shared/roomRepository.ts`
- Modify: `tests/cloudfunctions/submitMove.test.ts`
- Create: `tests/contracts/online-protocol.contract.test.ts`
- Create: `tests/contracts/support/fakeOnlineRoomClient.ts`
- Create: `tests/contracts/online-room-session.test.ts`
- Delete later in Gate 6: `src/services/cloudInit.ts`, `src/services/cloudRoomService.ts`, `src/services/authService.ts`, `src/services/shareService.ts`, `src/stores/room.ts`

**Preconditions / Notes:**
- Keep room creation/join/share/start logic in the interaction module, even if the room page remains on old wiring until Gate 6.
- The online session tests should use a fake transport/client; do not require a real CloudBase environment in unit tests.
- Cloud functions should import game logic from `src/rules` and room/session DTOs from `src/interaction/contracts/online.ts` only.

**Verification:**
- Run: `npm test -- tests/contracts/online-protocol.contract.test.ts tests/contracts/online-room-session.test.ts tests/cloudfunctions/submitMove.test.ts`
- Run: `npm run build:cloud`
- Run: `npm run typecheck`
- Expected: the online protocol tests are green, cloud functions bundle successfully, and online session behavior is covered without real CloudBase access.

**Continue when:**
- The online room flow has shared DTO/reason definitions used by both client and cloud functions.
- The online `GameSession` implementation passes the shared session contract suite.
- Cloud functions no longer import legacy `src/core` or app-layer types.

**Stop and report when:**
- Aligning client/server DTOs requires a destructive room-document migration in CloudBase.
- The online session contract needs extra public methods outside the approved session boundary.

- [ ] Step 1: Write failing online protocol/session tests and confirm current contract drift.
- [ ] Step 2: Run the targeted tests and confirm the current failure.
- [ ] Step 3: Implement the online client/session/contract files and repoint cloud functions to the shared DTOs.
- [ ] Step 4: Re-run the targeted verification, including the cloud-function build.
- [ ] Step 5: Commit a checkpoint if useful.

---

### Gate 6: Move page wiring into `src/app`, switch the UI to public APIs only, and remove legacy adapters

**Goal:**
- Make `src/app` the only composition layer, wire both local and online play through `GameSession`, and delete the old pages/stores/services/components leftovers once their behavior is replaced.

**Files:**
- Create: `src/app/stores/player.ts`
- Create: `src/app/stores/session.ts`
- Create: `src/app/composables/useBoardDraft.ts`
- Create: `src/app/pages/home/index.vue`
- Create: `src/app/pages/room/index.vue`
- Create: `src/app/pages/game/index.vue`
- Modify: `src/pages.json`
- Modify: `src/main.ts`
- Modify: `src/App.vue`
- Modify: `src/interaction/index.ts`
- Modify: `src/rendering/index.ts`
- Create: `tests/integration/app-game-page.test.ts`
- Create: `tests/integration/app-room-flow.test.ts`
- Modify: `tests/architecture/module-boundaries.test.ts`
- Modify: `tests/architecture/public-entrypoints.test.ts`
- Delete: `src/pages/home/index.vue`, `src/pages/room/index.vue`, `src/pages/game/index.vue` after replacement or convert them to thin host wrappers if uni-app requires route files to stay there.
- Delete: `src/stores/game.ts`
- Delete: `src/stores/room.ts`
- Delete: `src/stores/player.ts`
- Delete: `src/services/cloudInit.ts`
- Delete: `src/services/cloudRoomService.ts`
- Delete: `src/services/authService.ts`
- Delete: `src/services/shareService.ts`
- Delete: any temporary adapters introduced in Gates 4–5.

**Preconditions / Notes:**
- Preferred final state: `src/pages.json` points directly at `app/pages/*`.
- Fallback if uni-app refuses nested page paths: keep `src/pages/*` as tiny host wrappers that only import/render the real `src/app/pages/*` implementation and contain no gameplay, rendering, or interaction logic. This still satisfies the architecture goal because the real logic lives in `src/app`.
- `src/app` files may import only public APIs: `@/rules`, `@/rendering`, `@/interaction`.

**Verification:**
- Run: `npm test -- tests/architecture/module-boundaries.test.ts tests/architecture/public-entrypoints.test.ts tests/contracts/local-ai-session.test.ts tests/contracts/online-room-session.test.ts tests/integration/app-game-page.test.ts tests/integration/app-room-flow.test.ts`
- Run: `npm run typecheck`
- Run: `npm run build:mp-weixin`
- Run: `rg "@/core|useGameStore|useRoomStore|from '@/services'|from '@/components'|from '@/stores/(game|room)" src tests --glob '*.{ts,vue}'`
- Expected: app integration tests pass, the mini-program build passes, and no legacy gameplay/store/service imports remain in production code.

**Continue when:**
- The UI is driven through `src/app` + public module APIs only.
- Both local and online play are wired through `GameSession` where gameplay occurs.
- Legacy store/service wrappers are gone or reduced to framework-required host shells only.

**Stop and report when:**
- uni-app routing requires a structural exception beyond thin host wrappers.
- Rewiring pages reveals a product decision not covered by the approved design, such as adding lobby metadata to the public `GameSession` contract.

- [ ] Step 1: Write failing integration/architecture tests for the app layer and route wiring.
- [ ] Step 2: Run the targeted tests and confirm the current failure.
- [ ] Step 3: Add the app-layer pages/stores, rewire routing/navigation, and remove legacy adapters.
- [ ] Step 4: Re-run the targeted verification, including the app build.
- [ ] Step 5: Commit a checkpoint if useful.

---

### Gate 7: Promote durable architecture docs and run full verification

**Goal:**
- Update long-lived project docs to match the final architecture and prove the refactor with the full test/build suite.

**Files:**
- Modify: `README.md`
- Review only: `docs/superpowers/specs/2026-05-04-sprouts-architecture-boundaries-design.md`
- Review only: `docs/superpowers/plans/2026-05-04-sprouts-architecture-boundaries-refactor.md`

**Preconditions / Notes:**
- Do not leave the durable architecture explanation only in `docs/superpowers/...`; promote the essentials into `README.md`.
- Keep docs factual. Document the final structure that actually shipped, including any framework host-wrapper exception if one was needed.

**Verification:**
- Run: `npm test`
- Run: `npm run typecheck`
- Run: `npm run build:cloud`
- Run: `npm run build:mp-weixin`
- Run: `rg "@/core|src/core|localGameService|cloudRoomService|useGameStore|useRoomStore" src cloudfunctions/src tests --glob '*.{ts,vue}'`
- Expected: all verification commands pass, and the legacy architecture markers are gone from production code.

**Continue when:**
- Full verification is green.
- README documents the final architecture and public boundary rules.
- The repo is ready for normal implementation completion/PR preparation.

**Stop and report when:**
- Full verification still fails after one bounded local fix attempt.
- The actual final structure differs materially from the approved design and needs user review.

- [ ] Step 1: Write or update the durable README architecture section before the final verification run.
- [ ] Step 2: Run the full verification suite and confirm the current result.
- [ ] Step 3: Fix only issues directly caused by the refactor.
- [ ] Step 4: Re-run the full verification until green.
- [ ] Step 5: Commit a final checkpoint if useful.
