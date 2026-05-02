# Sprouts 微信小程序 v1 Implementation Plan

> **Execution model:** This plan is designed for a single continuous executor. Start it with `/run-plan <plan-file>` after approval. The runner creates task branches for the touched repo(s), keeps status in `.pi/runs/...`, and only stops early for explicit stop conditions.

**Goal:** Build a complete playable Sprouts v1 WeChat mini program with friend room play, heuristic AI play, freehand drawing, strict validation, and automatic win/loss detection.

**Architecture:** Create a uni-app + Vue 3 + TypeScript application whose UI calls shared pure game modules under `src/core`. Online play uses WeChat CloudBase room documents and bundled cloud functions that reuse the same core rules for authoritative validation. AI and local play run in the client but must only submit moves that pass the shared rules engine.

**Tech Stack:** uni-app, Vue 3, TypeScript, Pinia, WeChat Mini Program Canvas, WeChat CloudBase, Vitest, vue-tsc, esbuild for cloud function bundling.

**Repo Scope:** Single repo/subproject: `/Users/wuke/code/vikata/sprouts`. Do not read, modify, copy, or reference `sprouts/log/`, `sprouts/1-0811/`, or `sprouts/not-work/`.

---

## Scope Check

The approved spec spans several coupled subsystems: game rules, geometry, AI, UI, and CloudBase synchronization. Keep this as one continuous v1 plan because all parts depend on a shared `GameState`/`MoveDraft` contract, but implement it as independently verifiable gates. Continue automatically between gates when each gate's verification passes.

## Current Repository Context

At planning time, the usable Sprouts project contains only:

- `README.md` — game rules/background.
- `PROJECT.md` — short project overview.
- `docs/superpowers/specs/2026-04-30-sprouts-v1-design.md` — approved design spec.

There are unrelated/invalid old generated directories that must remain ignored:

- `log/`
- `1-0811/`
- `not-work/`

There may also be local untracked files such as `.DS_Store` or `.superpowers/`; do not include them in implementation commits.

## File Structure / Responsibility Map

### Project and tooling files

- Create: `.gitignore` — ignore `node_modules/`, `dist/`, `unpackage/`, `.superpowers/`, `.DS_Store`, coverage, cloud build output if needed.
- Create: `package.json` — npm scripts and dependencies for uni-app, tests, typecheck, and cloud function bundling.
- Create: `tsconfig.json` — TypeScript config for app and shared core.
- Create: `vite.config.ts` — uni-app Vite plugin config plus test aliases.
- Create: `vitest.config.ts` — Vitest environment, aliases, coverage config.
- Create: `src/env.d.ts` — uni-app/Vite/WeChat type declarations.
- Create: `scripts/build-cloudfunctions.mjs` — bundle cloud function TypeScript entries into uploadable `cloudfunctions/dist/<function>/index.js` directories.
- Create: `cloudfunctions/package.cloud.json` — package template copied into each bundled cloud function directory with `wx-server-sdk` dependency.

### App shell and page files

- Create: `src/main.ts` — Vue app bootstrap with Pinia.
- Create: `src/App.vue` — app root and global lifecycle hooks.
- Create: `src/pages.json` — uni-app pages and navigation style.
- Create: `src/manifest.json` — WeChat mini program configuration; keep `appid` and CloudBase env placeholders empty/documented, never hardcode secrets.
- Create: `src/uni.scss` — global design tokens for paper/ink visual style.
- Create: `src/pages/home/index.vue` — mode entry, create/join room, AI play.
- Create: `src/pages/room/index.vue` — waiting room, room code, share, ready/start.
- Create: `src/pages/game/index.vue` — game screen, turn info, result modal, error banner.
- Create: `src/components/BoardCanvas.vue` — canvas drawing, touch sampling, board rendering, draft stroke feedback.
- Create: `src/components/PlayerBadge.vue` — avatar/nickname/side/turn display.
- Create: `src/components/GameResultModal.vue` — win/loss overlay and navigation actions.
- Create: `src/components/DebugOverlay.vue` — optional debug layer for sampled points, grid, candidate paths.

### Client stores and services

- Create: `src/stores/player.ts` — authorized WeChat profile and openid/local profile state.
- Create: `src/stores/game.ts` — current `GameState`, current draft, validation result, mode.
- Create: `src/stores/room.ts` — room document, room watch lifecycle, connection status.
- Create: `src/services/authService.ts` — explicit WeChat profile authorization and openid lookup wrapper.
- Create: `src/services/cloudInit.ts` — CloudBase init wrapper; reads configured env id without hardcoding secrets.
- Create: `src/services/cloudRoomService.ts` — calls cloud functions and watches `rooms` document.
- Create: `src/services/localGameService.ts` — local AI mode orchestration.
- Create: `src/services/shareService.ts` — room share path generation/parsing helpers.

### Shared core game logic

- Create: `src/core/models.ts` — `Point`, `GameNode`, `GameStroke`, `MoveDraft`, `Move`, `GameState`, `ValidationResult`, room/player types.
- Create: `src/core/constants.ts` — board dimensions, hit radii, geometry tolerances, grid sizes, AI weights.
- Create: `src/core/initialState.ts` — fixed 3-node board initialization.
- Create: `src/core/geometry/math.ts` — distance, interpolation, orientation, bounds helpers.
- Create: `src/core/geometry/polyline.ts` — simplification, length, nearest point, sprout placement helpers.
- Create: `src/core/geometry/intersections.ts` — segment/polyline intersection with tolerance and allowed endpoint contact.
- Create: `src/core/geometry/collision.ts` — node/stroke collision checks.
- Create: `src/core/geometry/grid.ts` — occupancy grid generation and path search for availability/AI.
- Create: `src/core/rules/degree.ts` — degree checks and degree update helpers.
- Create: `src/core/rules/validation.ts` — `validateMoveDraft(gameState, draft)`.
- Create: `src/core/rules/applyMove.ts` — `applyMove(gameState, move)` returns a new immutable state.
- Create: `src/core/rules/availability.ts` — `hasLegalMove`, endpoint pair enumeration, candidate path checks.
- Create: `src/core/rules/result.ts` — turn switching and winner detection.
- Create: `src/core/ai/candidates.ts` — legal AI candidate generation.
- Create: `src/core/ai/scoring.ts` — heuristic scoring.
- Create: `src/core/ai/selectMove.ts` — choose one AI move with bounded randomness.
- Create: `src/core/index.ts` — exports for app and cloud bundles.

### CloudBase function source files

- Create: `cloudfunctions/src/_shared/context.ts` — initialize `wx-server-sdk`, get db/openid, parse input.
- Create: `cloudfunctions/src/_shared/roomRepository.ts` — room document read/write helpers.
- Create: `cloudfunctions/src/createRoom/index.ts` — create room and initial state.
- Create: `cloudfunctions/src/joinRoom/index.ts` — join a waiting room.
- Create: `cloudfunctions/src/startGame/index.ts` — start when both players are ready.
- Create: `cloudfunctions/src/submitMove/index.ts` — authoritative move validation and atomic update.
- Create: `cloudfunctions/src/cleanupRooms/index.ts` — remove expired/ended room documents.

### Test files

- Create: `tests/core/initialState.test.ts`
- Create: `tests/core/geometry.math.test.ts`
- Create: `tests/core/geometry.polyline.test.ts`
- Create: `tests/core/geometry.intersections.test.ts`
- Create: `tests/core/rules.validation.test.ts`
- Create: `tests/core/rules.applyMove.test.ts`
- Create: `tests/core/rules.availability.test.ts`
- Create: `tests/core/ai.test.ts`
- Create: `tests/services/localGameService.test.ts`
- Create: `tests/cloudfunctions/submitMove.test.ts`
- Create: `tests/fixtures/gameStates.ts` — reusable board states for tests.

### Durable docs

- Modify: `README.md` — add v1 run/test/deploy notes after implementation.
- Create or modify: `PROJECT.md` — add durable architecture summary if it remains the project overview location.
- Keep: `docs/superpowers/specs/2026-04-30-sprouts-v1-design.md` — approved spec, do not rewrite unless a spec change is explicitly approved.

## Global Implementation Constraints

- Work only inside `/Users/wuke/code/vikata/sprouts` except normal package manager cache access.
- Do not touch `log/`, `1-0811/`, or `not-work/`.
- Do not hardcode secrets, CloudBase env IDs, or app IDs. Use placeholders and docs.
- Keep core functions small and focused; split functions that grow beyond roughly 50 lines.
- Core game logic must be deterministic and testable without mini program runtime.
- Client-side validation improves UX; cloud function validation is authoritative for online play.
- For long-running dev servers, use tmux, e.g. `tmux new-session -d -s pi-sprouts-dev "cd /Users/wuke/code/vikata/sprouts && zsh -c 'source \"$HOME/.zshrc\" && npm run dev:mp-weixin'"`.
- Direct `npm test`, `npm run typecheck`, and build commands are acceptable as bounded verification commands.

---

## Gate 1: Bootstrap uni-app + TypeScript Project

**Goal:**
- Create a clean uni-app Vue 3 TypeScript project skeleton with test/build tooling, without implementing game rules yet.

**Files:**
- Create: `.gitignore`
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `vitest.config.ts`
- Create: `src/env.d.ts`
- Create: `src/main.ts`
- Create: `src/App.vue`
- Create: `src/pages.json`
- Create: `src/manifest.json`
- Create: `src/uni.scss`
- Create: `src/pages/home/index.vue`

**Preconditions / Notes:**
- Use `npm` unless the repository already has a lockfile for another package manager. At planning time no lockfile exists.
- `src/manifest.json` must include placeholders only. Do not insert a real appid or env id.
- Add `.superpowers/` and `.DS_Store` to `.gitignore` because brainstorming artifacts and macOS metadata must not be committed.

**Verification:**
- Run: `npm install`
- Run: `npm test`
- Run: `npm run typecheck`
- Run: `npm run build:mp-weixin`
- Expected: commands pass; build output is generated under uni-app output directories and ignored by git.

**Continue when:**
- The app skeleton builds for `mp-weixin`, typecheck passes, and a placeholder home page exists.

**Stop and report when:**
- Required uni-app packages cannot be installed after one bounded retry.
- The selected tooling cannot build a minimal `mp-weixin` app without changing the approved tech stack.
- A real WeChat appid or CloudBase env id is required to proceed.

- [ ] Step 1: Create project config and minimal uni-app source files.
- [ ] Step 2: Add scripts: `test`, `typecheck`, `build:mp-weixin`, `dev:mp-weixin`, `build:cloud`, and `verify`.
- [ ] Step 3: Install dependencies.
- [ ] Step 4: Run the verification commands and fix only bootstrap issues.
- [ ] Step 5: Commit a checkpoint if the branch is clean and verification passes.

---

## Gate 2: Core Models and Initial 3-Point Game State

**Goal:**
- Define stable shared types and initialize a fixed 3-point Sprouts board.

**Files:**
- Create: `src/core/models.ts`
- Create: `src/core/constants.ts`
- Create: `src/core/initialState.ts`
- Create: `src/core/index.ts`
- Create: `tests/fixtures/gameStates.ts`
- Create: `tests/core/initialState.test.ts` or include initial-state tests in `tests/core/rules.applyMove.test.ts`

**Preconditions / Notes:**
- Use `GameStroke` to represent one drawn move curve. A stroke contains `fromNodeId`, `toNodeId`, `sproutNodeId`, and the full `polyline`. Store node degrees explicitly to avoid duplicating geometry around the new sprout node.
- Fixed board coordinate system should be logical coordinates, e.g. `BOARD_WIDTH = 750`, `BOARD_HEIGHT = 1000`, then Canvas scales to device pixels.
- Initial 3 points should be spaced for phone portrait play and not near edges.

**Verification:**
- Run: `npm test -- tests/core/initialState.test.ts` or the chosen test file.
- Run: `npm run typecheck`
- Expected: initial state has 3 nodes, 0 strokes, each node degree 0, `currentTurn = 'black'`, `moveNo = 0`, `status = 'playing'`.

**Continue when:**
- The model compiles and initial-state tests pass.

**Stop and report when:**
- Implementing the model requires changing approved v1 rules, such as supporting variable initial point counts.

- [ ] Step 1: Write failing tests for `createInitialGameState()`.
- [ ] Step 2: Run the targeted tests and confirm failure.
- [ ] Step 3: Implement model types and initial-state factory.
- [ ] Step 4: Re-run targeted tests and typecheck.
- [ ] Step 5: Commit a checkpoint if useful.

---

## Gate 3: Geometry Primitives and Polyline Processing

**Goal:**
- Implement deterministic geometry utilities for freehand stroke simplification and collision checks.

**Files:**
- Create: `src/core/geometry/math.ts`
- Create: `src/core/geometry/polyline.ts`
- Create: `src/core/geometry/intersections.ts`
- Create: `src/core/geometry/collision.ts`
- Modify: `src/core/index.ts`
- Create: `tests/core/geometry.math.test.ts`
- Create: `tests/core/geometry.polyline.test.ts`
- Create: `tests/core/geometry.intersections.test.ts`

**Preconditions / Notes:**
- Implement with tolerances from `src/core/constants.ts`, not magic numbers scattered through code.
- Handle near-collinear and endpoint-touch cases explicitly.
- Distinguish allowed endpoint contact from illegal mid-stroke intersection.
- `simplifyPolyline` should preserve first and last points.

**Verification:**
- Run: `npm test -- tests/core/geometry.math.test.ts tests/core/geometry.polyline.test.ts tests/core/geometry.intersections.test.ts`
- Run: `npm run typecheck`
- Expected: tests pass for crossing segments, non-crossing segments, endpoint-touch cases, point-to-segment distance, polyline simplification, and node collision.

**Continue when:**
- Geometry utilities pass targeted tests and expose stable APIs for rules.

**Stop and report when:**
- Numeric instability prevents reliable segment intersection after one bounded fix attempt.
- The implementation needs a non-TypeScript native geometry dependency that is not compatible with WeChat mini programs.

- [ ] Step 1: Write failing tests for distances, intersections, simplification, and collision tolerances.
- [ ] Step 2: Run targeted tests and confirm failures.
- [ ] Step 3: Implement minimal geometry utilities.
- [ ] Step 4: Re-run targeted tests and typecheck.
- [ ] Step 5: Add edge-case tests discovered during implementation.

---

## Gate 4: Move Validation and Move Application Rules

**Goal:**
- Enforce Sprouts v1 rules for endpoints, degree limits, crossing, node contact, sprout placement, and immutable state updates.

**Files:**
- Create: `src/core/rules/degree.ts`
- Create: `src/core/rules/validation.ts`
- Create: `src/core/rules/applyMove.ts`
- Modify: `src/core/index.ts`
- Create: `tests/core/rules.validation.test.ts`
- Create: `tests/core/rules.applyMove.test.ts`
- Modify: `tests/fixtures/gameStates.ts`

**Preconditions / Notes:**
- A normal connection consumes 1 degree on each endpoint.
- A self-loop consumes 2 degrees on the same endpoint.
- The new sprout node starts with degree 2.
- Applying a move increments `moveNo`, appends one `GameStroke`, appends one `GameNode`, updates endpoint degrees, and toggles `currentTurn` unless the game is ended later by result logic.
- Validation should return explicit reason codes matching UI needs.

**Verification:**
- Run: `npm test -- tests/core/rules.validation.test.ts tests/core/rules.applyMove.test.ts`
- Run: `npm run typecheck`
- Expected: legal normal move passes; legal self-loop passes only with at least 2 remaining degree; degree overflow fails; crossing existing stroke fails; touching unrelated node fails; invalid sprout position fails; applying a move creates a new degree-2 node.

**Continue when:**
- Rules can validate and apply one or more moves without UI/cloud dependencies.

**Stop and report when:**
- A validation behavior conflicts with the approved README/spec rules and requires product judgment.

- [ ] Step 1: Write failing validation and apply-move tests.
- [ ] Step 2: Run tests and confirm failures.
- [ ] Step 3: Implement degree helpers.
- [ ] Step 4: Implement `validateMoveDraft` using geometry utilities.
- [ ] Step 5: Implement `applyMove` immutably.
- [ ] Step 6: Re-run targeted tests and typecheck.

---

## Gate 5: Automatic Legal-Move Availability and Game Result

**Goal:**
- Automatically determine whether the next player has any legal move, using endpoint enumeration and grid path search.

**Files:**
- Create: `src/core/geometry/grid.ts`
- Create: `src/core/rules/availability.ts`
- Create: `src/core/rules/result.ts`
- Modify: `src/core/rules/applyMove.ts` if result checks are integrated there.
- Modify: `src/core/index.ts`
- Create: `tests/core/rules.availability.test.ts`
- Modify: `tests/fixtures/gameStates.ts`

**Preconditions / Notes:**
- This is an engineering availability detector, not a full topology theorem prover.
- Be conservative: if a legal path is found, report available. If no path is found at configured grid resolution, report unavailable.
- Use multiple candidate route attempts or multi-resolution grid if needed for reliability.
- Keep debug data optional: candidate paths and blocked cells should be retrievable for `DebugOverlay` without affecting production logic.

**Verification:**
- Run: `npm test -- tests/core/rules.availability.test.ts`
- Run: `npm test -- tests/core/rules.validation.test.ts tests/core/rules.applyMove.test.ts`
- Run: `npm run typecheck`
- Expected: fresh 3-point board has legal moves; constructed blocked/dead states report no legal moves; degree-exhausted nodes are ignored; candidate paths returned by availability pass `validateMoveDraft`.

**Continue when:**
- `hasLegalMove(gameState)` and `finishTurnOrDetectWinner(gameState)` behave on typical and boundary fixtures.

**Stop and report when:**
- Availability detection remains flaky for simple fixtures after one bounded fix attempt.
- A fully rigorous topology model appears necessary to satisfy accepted v1 tests.

- [ ] Step 1: Write failing tests for fresh board, degree-dead board, and blocked-path board.
- [ ] Step 2: Run targeted tests and confirm failures.
- [ ] Step 3: Implement occupancy grid and path search.
- [ ] Step 4: Implement endpoint-pair enumeration and `hasLegalMove`.
- [ ] Step 5: Implement result helper that marks winner when next player has no moves.
- [ ] Step 6: Re-run targeted tests and typecheck.

---

## Gate 6: Heuristic AI Engine

**Goal:**
- Implement a medium-strength AI that generates legal candidates, scores them, and selects a move without ever submitting illegal moves.

**Files:**
- Create: `src/core/ai/candidates.ts`
- Create: `src/core/ai/scoring.ts`
- Create: `src/core/ai/selectMove.ts`
- Modify: `src/core/constants.ts`
- Modify: `src/core/index.ts`
- Create: `tests/core/ai.test.ts`

**Preconditions / Notes:**
- AI must reuse `hasLegalMove`, grid path generation, and `validateMoveDraft`.
- Keep randomness bounded and injectable, e.g. pass an RNG function for deterministic tests.
- First priority is legal complete play; strength tuning is secondary.

**Verification:**
- Run: `npm test -- tests/core/ai.test.ts tests/core/rules.availability.test.ts tests/core/rules.validation.test.ts`
- Run: `npm run typecheck`
- Expected: AI returns a legal move on a fresh board; AI returns `null` when no move exists; immediate winning candidate is scored above neutral candidates; repeated deterministic RNG produces stable selections.

**Continue when:**
- AI can play multiple turns in fixtures without illegal moves.

**Stop and report when:**
- Generating legal candidates requires changing the approved freehand/grid route approach.
- AI performance is too slow for a 3-point game after one bounded optimization attempt.

- [ ] Step 1: Write failing AI tests for legal candidate generation and scoring.
- [ ] Step 2: Run targeted tests and confirm failures.
- [ ] Step 3: Implement candidate generation.
- [ ] Step 4: Implement heuristic scoring.
- [ ] Step 5: Implement selection with deterministic RNG support.
- [ ] Step 6: Re-run tests and typecheck.

---

## Gate 7: Local Game Service and Store Orchestration

**Goal:**
- Connect the core engine to client state for local human-vs-AI play, without CloudBase yet.

**Files:**
- Create: `src/stores/player.ts`
- Create: `src/stores/game.ts`
- Create: `src/services/localGameService.ts`
- Create: `tests/services/localGameService.test.ts`
- Modify: `src/pages/home/index.vue`
- Modify: `src/pages/game/index.vue`

**Preconditions / Notes:**
- Keep stores thin; complex behavior belongs in services/core.
- `localGameService` should expose clear operations: `startAIGame`, `submitHumanMove`, `performAIMoveIfNeeded`, `resetGame`.
- Do not block UI with long AI work; for v1 3-point games it should be fast, but still structure as async-friendly.

**Verification:**
- Run: `npm test -- tests/services/localGameService.test.ts tests/core/ai.test.ts`
- Run: `npm run typecheck`
- Run: `npm run build:mp-weixin`
- Expected: local service can start a game, accept a legal human move, make an AI move, reject illegal human moves, and update result when no moves remain.

**Continue when:**
- Local non-visual game orchestration passes tests and the app still builds.

**Stop and report when:**
- Store/service design needs a different frontend state library than Pinia.

- [ ] Step 1: Write failing local service tests.
- [ ] Step 2: Run targeted tests and confirm failures.
- [ ] Step 3: Implement Pinia stores and local game service.
- [ ] Step 4: Add minimal page buttons to start AI game and navigate to game page.
- [ ] Step 5: Run tests, typecheck, and mini program build.

---

## Gate 8: Board Canvas Rendering and Freehand Input

**Goal:**
- Implement the playable board UI: render paper-style nodes/strokes, capture freehand input, snap endpoints, validate drafts, show errors, and submit local moves.

**Files:**
- Create: `src/components/BoardCanvas.vue`
- Create: `src/components/DebugOverlay.vue`
- Modify: `src/pages/game/index.vue`
- Modify: `src/stores/game.ts`
- Modify: `src/uni.scss`
- Optionally create: `src/utils/canvasScale.ts` — logical-to-device coordinate transforms.

**Preconditions / Notes:**
- Use logical board coordinates; convert touch coordinates to board coordinates.
- The user starts a draft by touching within hit radius of a live node.
- Endpoints should visually snap to nodes.
- On touch end, simplify the polyline and build a `MoveDraft`.
- Let the player confirm/adjust the sprout position in a simple v1 way. Acceptable v1 behavior: default sprout at the midpoint along the simplified polyline and allow tapping another interior point before submit if practical.
- Provide “重画当前线” before submission.

**Verification:**
- Run: `npm run typecheck`
- Run: `npm run build:mp-weixin`
- Manual in WeChat DevTools or real device:
  - A fresh board displays 3 points.
  - Drag from one live point to another shows an ink stroke.
  - Legal draft can be submitted in AI mode.
  - Illegal crossing/touching/degree cases show a reason and cannot submit.
  - “重画当前线” clears only the current draft.
- Expected: app builds and local AI game is manually playable through at least several turns.

**Continue when:**
- Freehand local play works well enough to complete a local AI game in the mini program simulator or real device.

**Stop and report when:**
- uni-app Canvas APIs cannot support required touch/render behavior on WeChat mini program without switching rendering technology.
- Sprout placement UX requires a product decision beyond the approved design.

- [ ] Step 1: Add Canvas component with only static board rendering.
- [ ] Step 2: Run build/typecheck.
- [ ] Step 3: Add touch sampling and draft rendering.
- [ ] Step 4: Wire endpoint snapping and validation results.
- [ ] Step 5: Wire local move submission and redraw.
- [ ] Step 6: Manually verify freehand local play.

---

## Gate 9: Paper-Handdrawn UI and Core Page Flow

**Goal:**
- Make the app feel like a paper-and-ink Sprouts game and complete the non-cloud page flow.

**Files:**
- Modify: `src/pages/home/index.vue`
- Modify: `src/pages/game/index.vue`
- Create: `src/components/PlayerBadge.vue`
- Create: `src/components/GameResultModal.vue`
- Modify: `src/uni.scss`
- Modify: `src/App.vue`

**Preconditions / Notes:**
- Keep style simple and performant for mini program.
- Use paper background, ink strokes, subtle handdrawn details via CSS/canvas jitter only where cheap.
- Accessibility: turn status and error text must be readable, not only color-coded.

**Verification:**
- Run: `npm run typecheck`
- Run: `npm run build:mp-weixin`
- Manual:
  - Home page shows “好友对战”, “加入房间”, “人机对战”.
  - AI mode can navigate to game and back.
  - Current turn, player side, errors, and result are visible.
- Expected: page flow is coherent and builds cleanly.

**Continue when:**
- The local user-facing flow is understandable and paper style is applied consistently.

**Stop and report when:**
- Achieving the visual style requires introducing a large UI framework or asset dependency not in the approved plan.

- [ ] Step 1: Create/finish reusable UI components.
- [ ] Step 2: Apply paper/ink theme tokens.
- [ ] Step 3: Wire result modal and navigation actions.
- [ ] Step 4: Build and manually verify page flow.

---

## Gate 10: Cloud Function Build Pipeline and Shared Core Bundling

**Goal:**
- Build uploadable CloudBase function directories from TypeScript sources while reusing `src/core` logic.

**Files:**
- Create: `scripts/build-cloudfunctions.mjs`
- Create: `cloudfunctions/package.cloud.json`
- Create: `cloudfunctions/src/_shared/context.ts`
- Create: `cloudfunctions/src/_shared/roomRepository.ts`
- Create: `cloudfunctions/src/createRoom/index.ts`
- Create: `cloudfunctions/src/joinRoom/index.ts`
- Create: `cloudfunctions/src/startGame/index.ts`
- Create: `cloudfunctions/src/submitMove/index.ts`
- Create: `cloudfunctions/src/cleanupRooms/index.ts`
- Modify: `package.json`
- Modify: `src/manifest.json`

**Preconditions / Notes:**
- Bundle each function into `cloudfunctions/dist/<functionName>/index.js`.
- Copy `cloudfunctions/package.cloud.json` to each dist function as `package.json`.
- Keep `wx-server-sdk` external or available via copied package; do not bundle secrets.
- `src/manifest.json` should point `mp-weixin.cloudfunctionRoot` to `cloudfunctions/dist` if compatible with uni-app/WeChat DevTools.

**Verification:**
- Run: `npm run build:cloud`
- Run: `node -e "const fs=require('fs'); for (const n of ['createRoom','joinRoom','startGame','submitMove','cleanupRooms']) { if (!fs.existsSync('cloudfunctions/dist/'+n+'/index.js')) throw new Error(n+' missing') }"`
- Run: `npm run typecheck`
- Expected: all function bundles are created and typecheck passes.

**Continue when:**
- Cloud functions can be bundled locally with no generated files accidentally staged unless intended.

**Stop and report when:**
- CloudBase upload requirements conflict with the bundling approach and require a different cloud deployment structure.

- [ ] Step 1: Write a minimal build script for one function.
- [ ] Step 2: Extend to all functions.
- [ ] Step 3: Add shared context/repository wrappers.
- [ ] Step 4: Run cloud build verification.
- [ ] Step 5: Adjust `.gitignore` for generated dist if appropriate; if dist must be uploaded via DevTools and committed, document why before staging.

---

## Gate 11: Cloud Room Service and Online Room Lifecycle

**Goal:**
- Implement create/join/start room behavior using CloudBase, with mocked tests for service contracts.

**Files:**
- Create: `src/services/cloudInit.ts`
- Create: `src/services/authService.ts`
- Create: `src/services/cloudRoomService.ts`
- Create: `src/services/shareService.ts`
- Create: `src/stores/room.ts`
- Modify: `src/stores/player.ts`
- Modify: `src/pages/home/index.vue`
- Create/modify: `src/pages/room/index.vue`
- Add tests if practical: `tests/services/cloudRoomService.test.ts`

**Preconditions / Notes:**
- WeChat profile authorization must happen via explicit user action.
- `authService` should gracefully handle missing permission and surface UI-friendly errors.
- `cloudRoomService` should wrap `wx.cloud.callFunction` and database watch behind typed methods.
- Share link should include `roomId` query param only; no personal data in URL.

**Verification:**
- Run: `npm run typecheck`
- Run: `npm run build:mp-weixin`
- If tests are added: `npm test -- tests/services/cloudRoomService.test.ts`
- Manual with configured CloudBase env in WeChat DevTools:
  - Create room calls cloud function.
  - Room page displays room code and player profile.
  - Share path contains room id.
  - Joining by room id calls `joinRoom` and updates the room document.
- Expected: build passes without a real env id hardcoded; manual CloudBase verification works after developer configures env locally.

**Continue when:**
- The UI can create and join rooms in a configured CloudBase environment, or mocked service tests pass and only external env setup remains.

**Stop and report when:**
- WeChat CloudBase env/appid credentials are required from the user.
- WeChat authorization API behavior differs enough to require product UX changes.

- [ ] Step 1: Implement cloud init and typed room service wrappers.
- [ ] Step 2: Implement explicit profile authorization flow.
- [ ] Step 3: Implement home create/join navigation.
- [ ] Step 4: Implement room page display and share helper.
- [ ] Step 5: Build/typecheck and manually verify with available CloudBase config.

---

## Gate 12: Authoritative Online Move Submission and Realtime Sync

**Goal:**
- Complete online gameplay by submitting moves through `submitMove`, watching room document changes, and handling conflicts/reconnects.

**Files:**
- Modify: `cloudfunctions/src/submitMove/index.ts`
- Modify: `cloudfunctions/src/createRoom/index.ts`
- Modify: `cloudfunctions/src/joinRoom/index.ts`
- Modify: `cloudfunctions/src/startGame/index.ts`
- Modify: `src/services/cloudRoomService.ts`
- Modify: `src/stores/room.ts`
- Modify: `src/stores/game.ts`
- Modify: `src/pages/room/index.vue`
- Modify: `src/pages/game/index.vue`
- Create: `tests/cloudfunctions/submitMove.test.ts`

**Preconditions / Notes:**
- `submitMove` must check `openid`, player side, room status, current turn, and `moveNo`.
- `submitMove` must run shared `validateMoveDraft` before applying moves.
- Updates must be atomic. If CloudBase transaction APIs are available in the target runtime, use them; otherwise use conditional update/version checks and handle failure explicitly.
- Client should treat room document as authority after every online update.

**Verification:**
- Run: `npm test -- tests/cloudfunctions/submitMove.test.ts tests/core/rules.validation.test.ts tests/core/rules.availability.test.ts`
- Run: `npm run build:cloud`
- Run: `npm run typecheck`
- Run: `npm run build:mp-weixin`
- Manual with two WeChat DevTools users/devices if possible:
  - Player A submits a legal move; Player B sees it via watch.
  - Player B cannot move when it is not their turn.
  - Duplicate/stale `moveNo` submission fails and client refreshes.
  - Ended game displays winner for both players.
- Expected: online move flow is authoritative, synchronized, and conflict-safe.

**Continue when:**
- Two-client online game can progress through multiple turns and reject invalid/stale submissions.

**Stop and report when:**
- CloudBase does not support the required atomic update pattern without redesign.
- Testing requires user-provided appid/env access that is not available.

- [ ] Step 1: Write mocked failing tests for `submitMove` conflict and validation cases.
- [ ] Step 2: Run tests and confirm failures.
- [ ] Step 3: Implement authoritative submit logic.
- [ ] Step 4: Wire client online submission to board UI.
- [ ] Step 5: Wire room document watch into game store.
- [ ] Step 6: Run tests/builds and manual two-client verification.

---

## Gate 13: Robust Error Handling, Debug Tools, and Parameter Tuning

**Goal:**
- Make the game debuggable and user-friendly around invalid strokes, network errors, AI failures, and availability edge cases.

**Files:**
- Modify: `src/core/constants.ts`
- Modify: `src/components/DebugOverlay.vue`
- Modify: `src/components/BoardCanvas.vue`
- Modify: `src/pages/game/index.vue`
- Modify: `src/services/cloudRoomService.ts`
- Modify: `src/services/localGameService.ts`
- Modify: `src/core/rules/validation.ts`
- Modify: `src/core/rules/availability.ts`

**Preconditions / Notes:**
- Keep debug overlay behind a compile-time or runtime dev flag; do not clutter normal UI.
- Error messages should map from validation/network reason codes to concise Chinese text.
- Preserve draft on transient network failure so the player can retry.

**Verification:**
- Run: `npm test -- tests/core/geometry.intersections.test.ts tests/core/rules.validation.test.ts tests/core/rules.availability.test.ts tests/core/ai.test.ts`
- Run: `npm run typecheck`
- Run: `npm run build:mp-weixin`
- Manual:
  - Invalid endpoint, crossing, touching node, and degree-limit errors each display distinct messages.
  - Network failure simulation keeps draft and allows retry.
  - Debug overlay can show sampled points/grid/candidates in development.
- Expected: no regressions; UX explains why actions fail.

**Continue when:**
- Error cases are understandable and debug tools help diagnose geometry issues.

**Stop and report when:**
- Tuning hit radii/grid sizes creates a tradeoff that needs product approval, such as allowing visually questionable lines for playability.

- [ ] Step 1: Add message mapping tests or targeted service tests where practical.
- [ ] Step 2: Implement user-facing error mapper.
- [ ] Step 3: Implement optional debug overlay data plumbing.
- [ ] Step 4: Tune constants on simulator/real device.
- [ ] Step 5: Re-run targeted tests and build.

---

## Gate 14: End-to-End Verification and Documentation Promotion

**Goal:**
- Verify the full v1, update durable docs, and leave the repo ready for review.

**Files:**
- Modify: `README.md`
- Modify: `PROJECT.md` if useful for durable architecture summary.
- Optionally create: `docs/cloudbase-setup.md` — only if README becomes too long.
- Do not modify: `docs/superpowers/specs/2026-04-30-sprouts-v1-design.md` unless the implementation intentionally changed approved behavior and the user approves the spec update.

**Preconditions / Notes:**
- This gate promotes durable knowledge out of `docs/superpowers/...`: setup, scripts, architecture, CloudBase deployment notes, and known v1 limitations.
- Do not claim CloudBase online play is verified unless it was actually tested with a configured env and two clients.

**Verification:**
- Run: `npm run verify`
- If `verify` is not stable, run separately:
  - `npm test`
  - `npm run typecheck`
  - `npm run build:cloud`
  - `npm run build:mp-weixin`
- Manual acceptance checklist:
  - Two users can enter the same room via share/room code and complete or progress through a game.
  - Human vs AI can complete a game.
  - Freehand legal lines submit; illegal lines cannot submit and show reasons.
  - Current draft can be redrawn.
  - Automatic win/loss appears when the next player has no legal move.
  - Refresh/re-enter restores current online room state.
- Expected: all automated checks pass; manual checks are either passed or explicitly documented as blocked by missing CloudBase credentials.

**Continue when:**
- Documentation is updated and all available verification passes.

**Stop and report when:**
- Any automated verification still fails after one bounded fix attempt.
- Manual online verification is blocked by missing user-provided WeChat/CloudBase configuration.
- Implementation diverges materially from the approved design spec.

- [ ] Step 1: Run full automated verification and fix bounded issues.
- [ ] Step 2: Perform manual local AI acceptance.
- [ ] Step 3: Perform manual online acceptance if CloudBase config is available.
- [ ] Step 4: Update README/PROJECT with setup, scripts, CloudBase notes, and limitations.
- [ ] Step 5: Run verification again after docs/config changes if code changed.
- [ ] Step 6: Prepare final summary with exact verification evidence.

---

## Final Success Criteria

The implementation is complete when all of the following are true:

- `npm test` passes.
- `npm run typecheck` passes.
- `npm run build:cloud` passes.
- `npm run build:mp-weixin` passes.
- The app provides AI play and online room play entry points.
- The board supports freehand stroke input and current-stroke redraw.
- The shared rules reject illegal moves and apply legal moves.
- AI never submits an illegal move in tests.
- Online `submitMove` uses server-side authoritative validation.
- Room document watch updates the opponent client.
- README or durable docs explain how to configure appid/env id and deploy cloud functions.

## Explicit Non-Goals for This Plan

- Do not add random matchmaking.
- Do not add historical battle records or replay storage.
- Do not add misère/反常制.
- Do not add variable initial point counts.
- Do not implement a full mathematical topology prover.
- Do not support non-WeChat targets in v1.
