# Sprouts Vector Geometry Redesign Implementation Plan

> **Execution model:** This plan is designed for a single continuous executor. Start it with `/run-plan <plan-file>` after approval. The runner creates task branches for the touched repo(s), keeps status in `.pi/runs/...`, and only stops early for explicit stop conditions.

**Goal:** Replace Sprouts’ fixed-board, clearance-based geometry with an unbounded zero-width vector model, independent camera rendering, live input assistance, complete face-based AI routing, and V2 online contracts.

**Architecture:** `GameState V2` stores only ideal nodes and zero-width vector edges. Rules derive a cached half-edge/face analysis from each immutable state, while rendering owns an unsynchronized camera and screen-space interaction aids. AI consumes the same derived face analysis as availability and builds validated routes inside a proven common face.

**Tech Stack:** Vue 3, TypeScript, uni-app Canvas, Pinia, Vitest, CloudBase cloud functions, `robust-predicates@3.0.3`.

**Repo Scope:** Single Git repository `/Users/wuke/code/vikata`; modify only the isolated `sprouts/` project.

---

## Approved References

- Design: `sprouts/docs/superpowers/specs/2026-07-13-sprouts-vector-geometry-redesign.md`
- Architecture boundaries: `sprouts/docs/superpowers/specs/2026-05-04-sprouts-architecture-boundaries-design.md`
- Existing topology design to supersede: `sprouts/docs/superpowers/specs/2026-05-04-sprouts-topology-availability-design.md`

Do not read or reuse files from sibling projects under `vikata/`.

## Worktree Protection

The current worktree already contains user changes. Preserve them; do not reset, overwrite, stage, or commit them accidentally:

- `sprouts/src/rendering/components/BoardCanvas.vue` — mounted mini-program Canvas context fix; this overlaps the planned rendering work and must be carried forward.
- `sprouts/tests/core/board-canvas-helpers.test.ts` — regression coverage for that Canvas context fix; preserve the assertions or replace them only with equivalent stronger coverage.
- `sprouts/src/interaction/online/cloudInit.ts` — local CloudBase configuration; out of scope and must never be staged.
- `sprouts/src/manifest.json` — local WeChat appid; out of scope and must never be staged.

Before every commit, inspect `git diff --cached --name-only`. The two local configuration files above must never appear in a commit.

## Long-Running Command Convention

Per project instructions, run all npm tests, typechecks, builds, dev servers, profiling servers, and dependency installation in project-prefixed `tmux` sessions. Use a gate-specific session and status file, for example:

```bash
rm -f /tmp/pi-sprouts-gN.log /tmp/pi-sprouts-gN.exit
tmux new-session -d -s pi-sprouts-gN \
  "cd /Users/wuke/code/vikata/sprouts && zsh -c 'source \"$HOME/.zshrc\" && <COMMAND> > /tmp/pi-sprouts-gN.log 2>&1; echo $? > /tmp/pi-sprouts-gN.exit'"
# Poll without attaching; inspect /tmp/pi-sprouts-gN.log and /tmp/pi-sprouts-gN.exit.
```

Never start a dev server with `&`; use `tmux`. Kill completed dev/profiling sessions explicitly.

## Global Continue / Stop Rules

**Continue automatically when:**

- The gate’s targeted tests pass.
- Known failures are explicitly listed as temporary within the current gate and are removed before the gate ends.
- Changes stay inside `sprouts/` and follow the approved V2 design.

**Stop and report when:**

- Implementation would require topology, face IDs, or camera data to become a second authoritative persisted state.
- A valid same-face endpoint pair cannot be routed after the bounded multi-scale algorithm and the failing state has been minimized.
- `robust-predicates` cannot pass both WeChat and CloudBase builds, and replacing it would require an unapproved numeric design.
- Preserving the existing `BoardCanvas.vue` user changes becomes impossible without choosing between two behaviors.
- Any sibling project or additional repository must be modified.
- A destructive data migration is needed; the approved behavior is rejection of V1 state, not migration.
- A security credential, appid, envId, or secret would be committed.
- A product decision beyond the approved spec is required.

## File Structure / Responsibility Map

### Rules production files

- Modify: `sprouts/package.json` — add the robust orientation predicate dependency.
- Modify: `sprouts/package-lock.json` — lock the dependency.
- Modify: `sprouts/src/rules/models.ts` — define `schemaVersion: 2`, vector edges, path-located sprout data, connectable-pair DTOs, and validation reasons.
- Modify: `sprouts/src/rules/constants.ts` — retain only rule constants and numeric safety limits; remove board and visual clearances.
- Modify: `sprouts/src/rules/initialState.ts` — create three ideal nodes in world coordinates without board dimensions.
- Create: `sprouts/src/rules/geometry/predicates.ts` — wrap `robust-predicates` behind project-owned orientation/equality semantics.
- Create: `sprouts/src/rules/geometry/segmentRelations.ts` — exact zero-width segment relation classification.
- Modify: `sprouts/src/rules/geometry/math.ts` — keep metric helpers but remove board-bound logic and rule tolerances.
- Modify: `sprouts/src/rules/geometry/polyline.ts` — canonical path helpers, path-location calculation, and exact split-at-sprout.
- Rewrite: `sprouts/src/rules/geometry/intersections.ts` — polyline relations built on robust predicates, with exact allowed endpoint contacts.
- Rewrite: `sprouts/src/rules/geometry/collision.ts` — point-on-path semantics with no node clearance.
- Delete: `sprouts/src/rules/geometry/grid.ts` — pixel-grid route search is obsolete.
- Modify: `sprouts/src/rules/engine/validation.ts` — V2 zero-width draft validation.
- Modify: `sprouts/src/rules/engine/applyMove.ts` — split each accepted move into two vector edges at an exact path location.
- Modify: `sprouts/src/rules/engine/availability.ts` — use derived faces only; remove fixed candidate paths.
- Modify: `sprouts/src/rules/engine/result.ts` — retain finish semantics over the new availability API.
- Modify: `sprouts/src/rules/engine/facade.ts` — expose V2 APIs without leaking implementation internals.
- Rewrite: `sprouts/src/rules/topology/types.ts` — unbounded half-edge, boundary-walk, face, sector, and analysis types.
- Rewrite: `sprouts/src/rules/topology/embedding.ts` — build a planar graph from vector edges with no artificial frame.
- Rewrite: `sprouts/src/rules/topology/faces.ts` — derive bounded faces, holes, bridges, disconnected components, and the unbounded face.
- Rewrite: `sprouts/src/rules/topology/reachability.ts` — map nodes to incident faces and enumerate connectable pairs with `faceId`.
- Create: `sprouts/src/rules/topology/cache.ts` — `WeakMap<GameState, VectorAnalysis>` cache and initial-state fast path.
- Create: `sprouts/src/rules/routing/types.ts` — face-router inputs, diagnostics, and route result.
- Create: `sprouts/src/rules/routing/sectorSamples.ts` — adaptive interior samples around face-boundary vertices.
- Create: `sprouts/src/rules/routing/visibilityGraph.ts` — validated visibility edges and deterministic graph search.
- Create: `sprouts/src/rules/routing/faceRouter.ts` — route different endpoints and self-loops inside one proven face.
- Modify: `sprouts/src/rules/index.ts` — export only the intended V2 public contract and remove grid/pixel APIs.

### Rendering and app production files

- Create: `sprouts/src/rendering/constants.ts` — screen-only line width, node radius, hit radius, sampling, and repulsion values.
- Create: `sprouts/src/rendering/camera/types.ts` — viewport and camera types.
- Create: `sprouts/src/rendering/camera/camera.ts` — fit, pan, zoom-at-anchor, world/screen conversion.
- Modify: `sprouts/src/rendering/scene/types.ts` — world-space scene without fixed board dimensions.
- Modify: `sprouts/src/rendering/scene/buildBoardScene.ts` — build render edges from V2 state.
- Modify: `sprouts/src/rendering/input/boardMapping.ts` — replace board scaling with camera transforms.
- Create: `sprouts/src/rendering/input/repulsion.ts` — pure screen-space soft-repulsion helper.
- Create: `sprouts/src/rendering/input/gestureController.ts` — idle camera gestures versus locked drawing gesture state.
- Modify: `sprouts/src/rendering/input/draftController.ts` — sampled preview equals submitted path; produce path-location sprout metadata.
- Modify: `sprouts/src/rendering/components/BoardCanvas.vue` — camera, vector redraw, fit-content, gestures, repulsion, draw scheduling, and first-frame behavior while preserving the mounted component context fix.
- Modify: `sprouts/src/rendering/index.ts` — export new camera/input APIs.
- Modify: `sprouts/src/env.d.ts` — add only Canvas/gesture typings actually required by the implementation.
- Modify: `sprouts/src/app/pages/game/index.vue` — expose fit/recovery behavior through rendering/session contracts and show AI retry when recoverable.
- Modify: `sprouts/src/app/stores/session.ts` — forward session recovery and retain immediate initial snapshot behavior.

### AI and interaction production files

- Modify: `sprouts/src/interaction/ai/candidates.ts` — build candidates from connectable pairs and face routes.
- Modify: `sprouts/src/interaction/ai/selectMove.ts` — rank only validated routed candidates.
- Modify: `sprouts/src/interaction/ai/scoring.ts` — score V2 states without triggering route synthesis from availability.
- Modify: `sprouts/src/interaction/ai/driver.ts` — distinguish true no-move from invariant-level routing failure.
- Modify: `sprouts/src/interaction/contracts/session.ts` — add recoverable phase/flag and a generic retry operation.
- Modify: `sprouts/src/interaction/local/createLocalAiSession.ts` — multi-scale retry, recoverable failure, and no permanent opponent-turn lock.
- Modify: `sprouts/src/interaction/online/createOnlineRoomSession.ts` — V2 room validation and contract compatibility.
- Modify: `sprouts/src/interaction/online/cloudRoomClient.ts` — reject incompatible room versions explicitly.

### Online and cloud production files

- Modify: `sprouts/src/interaction/contracts/online.ts` — add room/game schema version and `UNSUPPORTED_STATE_VERSION` reasons.
- Modify: `sprouts/cloudfunctions/src/createRoom/index.ts` — create V2 rooms.
- Modify: `sprouts/cloudfunctions/src/startGame/index.ts` — reject incompatible rooms.
- Modify: `sprouts/cloudfunctions/src/submitMove/index.ts` — guard V2 before validation and use the V2 engine.
- Modify: `sprouts/cloudfunctions/src/_shared/roomRepository.ts` — preserve typed V2 room reads/writes.

### Test and fixture files

- Modify: `sprouts/tests/fixtures/gameStates.ts` — V2 fixtures; remove finite-board barrier assumptions.
- Create: `sprouts/tests/core/vector.predicates.test.ts` — robust orientation and segment relations.
- Create: `sprouts/tests/core/vector.path.test.ts` — path location, canonicalization, and edge splitting.
- Modify: `sprouts/tests/core/rules.validation.test.ts` — zero-width legality and near-miss behavior.
- Modify: `sprouts/tests/core/rules.applyMove.test.ts` — two-edge split and self-loop representation.
- Rewrite: `sprouts/tests/core/rules.topology.test.ts` — unbounded faces, holes, bridges, and disconnected components.
- Rewrite: `sprouts/tests/core/rules.availability.test.ts` — shared-face-only availability.
- Create: `sprouts/tests/core/rules.invariance.test.ts` — translation, rotation, uniform-scale, and camera independence.
- Create: `sprouts/tests/core/rules.face-router.test.ts` — route completeness and self-loop routing.
- Modify: `sprouts/tests/core/ai.test.ts` — random legal games and no AI stall.
- Modify: `sprouts/tests/core/initialState.test.ts` — V2 initial state without board bounds.
- Modify: `sprouts/tests/core/geometry.*.test.ts` — adapt retained public geometry helpers or remove obsolete tolerance assertions.
- Modify: `sprouts/tests/core/board-canvas-helpers.test.ts` — preserve component-context regression and add camera draw scheduling coverage.
- Modify: `sprouts/tests/contracts/rules-engine.contract.test.ts` — V2 facade.
- Modify: `sprouts/tests/contracts/board-scene.contract.test.ts` — camera-independent world scene.
- Modify: `sprouts/tests/contracts/board-input.contract.test.ts` — camera mapping and submitted-preview equality.
- Modify: `sprouts/tests/contracts/local-ai-session.test.ts` — recoverable AI failure and retry.
- Modify: `sprouts/tests/contracts/online-protocol.contract.test.ts` — V2/version mismatch.
- Modify: `sprouts/tests/contracts/online-room-session.test.ts` — V2 rooms.
- Modify: `sprouts/tests/contracts/support/*.ts` — V2 session fixtures and retry contract.
- Modify: `sprouts/tests/cloudfunctions/submitMove.test.ts` — V2 authoritative validation and V1 rejection.
- Modify: `sprouts/tests/integration/app-game-page.test.ts` — immediate initial scene, fit control, and recoverable AI UI.
- Modify: `sprouts/tests/integration/app-room-flow.test.ts` — V2 online room flow.
- Modify only if required: `sprouts/tests/architecture/*.test.ts` — maintain module boundaries and public-entrypoint restrictions.

### Durable docs

- Modify: `sprouts/README.md` — describe V2 vector rules, camera controls, version behavior, and verification.
- Modify: `sprouts/PROJECT.md` — replace the stale `src/core` architecture summary with current modules and V2 invariants.
- Modify: `sprouts/docs/superpowers/specs/2026-05-04-sprouts-topology-availability-design.md` — mark the bounded/clearance design as superseded by the 2026-07-13 design.

---

### Gate 0: Preserve User Work and Establish Evidence

**Goal:** Record the current failure mechanisms and startup timing before changing behavior.

**Files:**

- Inspect: all existing dirty files listed under Worktree Protection.
- Temporary diagnostic only: `.pi/runs/...` or `/tmp/pi-sprouts-*`; do not add diagnostic logs to the repository.
- Modify only if a stable regression can be captured immediately: `sprouts/tests/core/ai.test.ts`, `sprouts/tests/contracts/local-ai-session.test.ts`.

**Preconditions / Notes:**

- `createInitialGameState()` currently clones three static coordinates, so do not assume initial position computation is the slow stage.
- Current AI failure path leaves `currentTurn` on the AI and resolves the session phase as `opponent-turn`; the page remains disabled. Confirm this from a real or minimized state if possible.
- Existing finite-board “full-height barrier” fixtures are not valid no-move proofs in the approved unbounded plane and must not become V2 expectations.

**Verification:**

1. Baseline suite in tmux session `pi-sprouts-g0-tests`:
   ```bash
   npm test
   ```
2. Baseline H5 profiling server in `pi-sprouts-g0-h5`:
   ```bash
   npm run dev:h5
   ```
   Measure session creation, scene creation, Canvas context creation, and first draw using browser performance marks/devtools. Save the measured sequence in the runner status summary, not source control.
3. Run a bounded deterministic search over seeded AI games to find `hasLegalMove(state).available === true` with no AI draft. If found, minimize and commit the fixture; if not found, record the search bounds and retain the existing mocked session regression.

**Continue when:**

- Baseline pass/failure state is recorded.
- Existing dirty changes are understood and protected.
- Startup evidence identifies the slow boundary or explicitly shows that reproduction requires the mini-program runtime.

**Stop and report when:**

- The baseline fails for reasons unrelated to the known dirty work and cannot be isolated.
- The current user changes are internally inconsistent and no safe baseline can be established.

- [ ] Inspect `git status`, `git diff`, and recent Sprouts commits.
- [ ] Run baseline tests in tmux and record exact output.
- [ ] Profile H5 first draw and, when available, the WeChat mini-program first draw.
- [ ] Search for and minimize a real AI synthesis/availability mismatch.
- [ ] Add only stable regression tests; confirm they fail for the intended reason.
- [ ] Commit regression tests separately as `test: capture sprouts vector redesign regressions` if repository files changed.

### Gate 1: Add Robust Zero-Width Geometry Primitives

**Goal:** Establish reliable vector predicates and path operations before changing game state.

**Files:**

- Modify: `sprouts/package.json`, `sprouts/package-lock.json`.
- Create: `sprouts/src/rules/geometry/predicates.ts`, `sprouts/src/rules/geometry/segmentRelations.ts`.
- Modify: `sprouts/src/rules/geometry/math.ts`, `sprouts/src/rules/geometry/polyline.ts`, `sprouts/src/rules/geometry/intersections.ts`.
- Test: `sprouts/tests/core/vector.predicates.test.ts`, `sprouts/tests/core/vector.path.test.ts`, retained `geometry.*.test.ts`.

**Preconditions / Notes:**

- Install exactly `robust-predicates@3.0.3` in tmux session `pi-sprouts-g1-install`.
- Wrap its y-down `orient2d` API in project-owned functions; no caller imports the package directly.
- Distinguish segment relations explicitly: `disjoint`, `proper-cross`, `endpoint-touch`, `interior-touch`, `collinear-overlap`.
- No fixed epsilon may turn a near miss into a collision. Metric distance helpers may remain for rendering/input assistance only.

**Verification:**

Run in `pi-sprouts-g1-tests`:

```bash
npm test -- tests/core/vector.predicates.test.ts tests/core/vector.path.test.ts tests/core/geometry.intersections.test.ts tests/core/geometry.math.test.ts tests/core/geometry.polyline.test.ts
```

Expected: all targeted tests pass, including very small/large translated coordinates and near-collinear non-intersections.

Then run in `pi-sprouts-g1-build`:

```bash
npm run typecheck && npm run build:cloud && npm run build:mp-weixin
```

Expected: package works in TypeScript, CloudBase bundle, and mini-program bundle.

**Continue when:**

- All callers can classify geometric relations without rule clearances.
- Both builds accept the dependency.

**Stop and report when:**

- The dependency cannot bundle in either runtime.
- Reliable collinearity requires changing the approved numeric representation.

- [ ] Write failing predicate and path-split tests first.
- [ ] Confirm failures reflect missing robust semantics.
- [ ] Install and wrap `robust-predicates`.
- [ ] Implement segment relation and canonical path helpers.
- [ ] Re-run targeted tests and builds.
- [ ] Commit as `feat: add robust vector geometry primitives`.

### Gate 2: Cut Rules Over to GameState V2 and Unbounded Faces

**Goal:** Make ideal nodes and split vector edges the only authoritative rule state, with correct unbounded face availability.

**Files:**

- Modify/rewrite all rules files listed in the Rules production map except `routing/*`.
- Modify V2 fixtures and core/contract rules tests listed above.
- Delete only at the end of this gate if no caller remains: `sprouts/src/rules/geometry/grid.ts`.

**Preconditions / Notes:**

- Public `GameState` becomes V2; do not persist old `strokes` beside new `edges`.
- Prefer `MoveDraft.sprout` as a path location (`segmentIndex`, `t`) rather than a duplicate free coordinate. Derive the displayed sprout point from the canonical polyline.
- Each move creates two edges, including self-loops.
- Cache analyses by immutable state object in a `WeakMap`, not by `moveNo` alone.
- Face derivation must start from the unbounded plane; no enclosing board, edge inset, boundary attachment, or clearance segment is allowed.
- Bridge edges may appear twice in one boundary walk. Disconnected components can bound the same face. Isolated nodes must be located in the containing face.

**Verification:**

Run the first failing tests in `pi-sprouts-g2-red`:

```bash
npm test -- tests/core/rules.validation.test.ts tests/core/rules.applyMove.test.ts tests/core/rules.topology.test.ts tests/core/rules.availability.test.ts tests/core/rules.invariance.test.ts tests/contracts/rules-engine.contract.test.ts
```

After implementation, run the same command in `pi-sprouts-g2-green`, then run in `pi-sprouts-g2-allrules`:

```bash
npm test -- tests/core tests/contracts/rules-engine.contract.test.ts
```

Expected:

- Near visual misses are legal.
- Actual touches/crossings/overlaps are illegal.
- A finite open barrier never splits the unbounded face merely because it spans the former viewport.
- Closed loops and holes produce the expected separation.
- Translation, rotation, and positive uniform scaling preserve endpoint pairs and winner.
- `hasLegalMove()` never calls route construction.

**Continue when:**

- V2 rule tests and public contract pass.
- No production rule import references board width/height or visual clearances.
- The initial three-node state has one unbounded face via the fast path.

**Stop and report when:**

- Correct face grouping appears to require persisting topology as authority.
- A minimized valid planar graph cannot be assigned correct faces after one bounded algorithm correction.

- [ ] Write V2 state, split-edge, zero-width, unbounded-face, and invariance tests.
- [ ] Confirm old behavior fails those tests for the intended reasons.
- [ ] Change models and initial state to schema V2.
- [ ] Implement V2 validation and split-edge apply.
- [ ] Rewrite embedding, half-edge walks, face grouping, and reachability.
- [ ] Add the analysis cache and initial fast path.
- [ ] Update facade and all rule fixtures/contracts.
- [ ] Remove grid and rule-level visual constants once imports reach zero.
- [ ] Run targeted and all-rules verification.
- [ ] Commit as `refactor: migrate sprouts rules to vector state v2`.

### Gate 3: Introduce Camera-Based Vector Rendering and Fast Initial Paint

**Goal:** Render V2 world geometry through an independent camera and show initial nodes before any topology or AI work.

**Files:**

- Create/modify files under `sprouts/src/rendering/camera`, `scene`, `constants.ts`, `BoardCanvas.vue`, `index.ts`, and `src/env.d.ts` listed in the map.
- Modify: `sprouts/src/app/pages/game/index.vue`, `sprouts/src/app/stores/session.ts` only as required for the new scene/camera contract.
- Test: board scene/input/canvas helper contracts and app-game integration.

**Preconditions / Notes:**

- Preserve `getCurrentInstance()` and `uni.createCanvasContext('sprouts-board', componentInstance)` semantics from the existing dirty change.
- `BoardScene` remains world-space data and contains no authoritative board bounds.
- Camera state stays local to rendering; it must not enter Pinia game state, `GameSession`, or online DTOs.
- Render points are computed every draw. Node radius and line width are screen constants.
- Coalesce draw requests with one animation-frame scheduler; do not use a deep scene watcher that creates redundant first-frame contexts.

**Verification:**

Run in `pi-sprouts-g3-tests`:

```bash
npm test -- tests/contracts/board-scene.contract.test.ts tests/contracts/board-input.contract.test.ts tests/core/board-canvas-helpers.test.ts tests/integration/app-game-page.test.ts
```

Run in `pi-sprouts-g3-check`:

```bash
npm run typecheck && npm run build:mp-weixin
```

Profile H5 again in `pi-sprouts-g3-h5` with `npm run dev:h5`. Expected:

- Initial scene is synchronously available with three nodes.
- No topology analysis or AI route generation occurs before first board draw.
- World/screen transforms are inverse within floating precision.
- Zoom-at-anchor preserves the world point under the cursor/fingers.
- Fit-content works for initial, dense, and widely separated content.
- Existing mini-program component-context regression remains covered.

**Continue when:**

- Targeted tests and mini build pass.
- H5 first draw improves or the remaining delay is proven mini-runtime-specific and instrumented for Gate 8.

**Stop and report when:**

- uni-app’s Canvas API requires an unapproved renderer replacement.
- The existing mounted-context fix conflicts with camera redraw behavior.

- [ ] Write camera transform, fit-content, fixed-screen-size, and first-draw tests.
- [ ] Implement camera primitives and screen rendering constants.
- [ ] Update scene construction for V2 edges.
- [ ] Refactor BoardCanvas draw scheduling and vector transforms.
- [ ] Add idle pan/zoom and fit-content controls without drawing-time camera changes.
- [ ] Reprofile and run targeted checks.
- [ ] Commit as `feat: add camera-based vector board rendering`.

### Gate 4: Add Live Screen-Space Repulsion and Locked Drawing Gestures

**Goal:** Help users visibly avoid nearby geometry while keeping the submitted curve identical to the preview.

**Files:**

- Create: `sprouts/src/rendering/input/repulsion.ts`, `sprouts/src/rendering/input/gestureController.ts`.
- Modify: `sprouts/src/rendering/input/boardMapping.ts`, `draftController.ts`, `BoardCanvas.vue`, `rendering/index.ts`.
- Test: `board-input.contract.test.ts`, `board-canvas-helpers.test.ts`, and focused pure helper tests added under `sprouts/tests/core/`.

**Preconditions / Notes:**

- Repulsion distance is measured in screen coordinates and belongs only to rendering/input.
- Exclude selected endpoints from ordinary obstacle repulsion, then snap the first/last path points exactly.
- Test each proposed world-space extension against rule geometry. If local adjustment creates an intersection, retain the last safe sample and surface feedback.
- Do not run an invisible whole-path simplification after pointer release. Any point coalescing must be reflected in the live preview.
- Once drawing starts, freeze camera transforms until submit/cancel; extra touches cannot mutate the camera.

**Verification:**

Run in `pi-sprouts-g4-tests`:

```bash
npm test -- tests/contracts/board-input.contract.test.ts tests/core/board-canvas-helpers.test.ts tests/core/rules.validation.test.ts
```

Expected:

- A sample near a rendered node/edge is pushed away in screen space.
- The same gesture at different zoom levels has equivalent screen assistance.
- The adjusted preview points equal submitted world polyline points after inverse transform.
- A deliberate mathematical crossing remains rejected by rules.
- Camera state does not change during a draft.

**Continue when:**

- All input-assistance tests pass and no rule constant imports screen distances.

**Stop and report when:**

- Avoidance requires automatic global rerouting after release, contrary to approved visible-only adjustment.

- [ ] Write failing pure repulsion and gesture-state tests.
- [ ] Implement nearest-feature repulsion and safe extension search.
- [ ] Integrate adjusted samples into the live preview.
- [ ] Lock camera during drawing and restore idle gestures after finish/cancel.
- [ ] Verify at multiple zoom levels.
- [ ] Commit as `feat: add live vector input assistance`.

### Gate 5: Build Complete Face Routing and Recoverable AI Sessions

**Goal:** Replace fixed candidate templates with deterministic routes inside a proven common face and eliminate permanent AI-turn stalls.

**Files:**

- Create all `sprouts/src/rules/routing/*` files listed in the map.
- Modify rules facade/exports as needed to expose a narrow route API.
- Modify all AI/session files listed in the map.
- Modify AI, face-router, local-session, app-game, and shared-session contract tests.

**Preconditions / Notes:**

- The router receives `ConnectablePair` plus a common `faceId` from the existing analysis; it must not independently rediscover availability.
- Generate adaptive interior sector samples from local feature separation, not pixels or a fixed world clearance.
- Build only visibility edges whose open segment lies in the selected face and whose endpoint contacts match the route contract.
- Use deterministic ordering and bounded scales so online/debug reproductions are stable.
- Self-loops use two interior rays in one incident sector and a validated local loop.
- Candidate output always goes through `validateMoveDraft()` before scoring.
- Add `recoverable-error` (or equivalently explicit retryable snapshot state) and a generic session retry operation. A routing invariant failure must preserve state and expose retry/restart instead of leaving an unexplained `opponent-turn` lock.

**Verification:**

Run in `pi-sprouts-g5-router`:

```bash
npm test -- tests/core/rules.face-router.test.ts tests/core/ai.test.ts tests/contracts/local-ai-session.test.ts
```

Run a deterministic stress suite in `pi-sprouts-g5-stress`:

```bash
npm test -- tests/core/rules.face-router.test.ts tests/core/rules.invariance.test.ts tests/core/ai.test.ts --reporter=verbose
```

Expected:

- Every enumerated valid pair in the fixture/property corpus returns at least one validating route.
- Routes handle unbounded faces, holes, disconnected boundary components, bridges, narrow sectors, and self-loops.
- Seeded AI games run to a legitimate terminal state without synthesis stalls.
- Injected router failure produces a retryable session error, no winner, unchanged moveNo, and a working retry action.

**Continue when:**

- The route-completeness corpus and random-game stress tests pass deterministically.

**Stop and report when:**

- A minimized valid same-face pair still cannot be routed after bounded adaptive-scale retries.
- Fixing completeness would require adding a gameplay clearance or a persisted topology model.

- [ ] Write failing router fixtures and generated-state completeness tests.
- [ ] Implement sector samples, face membership checks, and visibility graph search.
- [ ] Implement different-node and self-loop routes.
- [ ] Replace AI fixed templates with face routes.
- [ ] Add multi-scale retry and recoverable session state.
- [ ] Update UI/session contracts for retry.
- [ ] Run deterministic stress verification.
- [ ] Commit as `feat: route ai moves through vector faces`.

### Gate 6: Upgrade Online Rooms and Cloud Functions to V2

**Goal:** Make clients and CloudBase share the V2 contract and reject old rooms explicitly.

**Files:**

- Modify all online/client/cloud files and tests listed in the map.
- Do not modify/stage local values in `sprouts/src/interaction/online/cloudInit.ts` or `sprouts/src/manifest.json`.

**Preconditions / Notes:**

- Add a room-level schema version as well as the game-state version so incompatibility can be rejected before deep validation.
- `UNSUPPORTED_STATE_VERSION` must be a stable protocol reason.
- `createRoom` creates only V2.
- `startGame`, `watchRoom` response handling, and `submitMove` reject V1 instead of migrating.
- The server remains authoritative: validate, apply, and finish on the cloud side.
- Camera and input state never enter DTOs.

**Verification:**

Run in `pi-sprouts-g6-tests`:

```bash
npm test -- tests/contracts/online-protocol.contract.test.ts tests/contracts/online-room-session.test.ts tests/cloudfunctions/submitMove.test.ts tests/integration/app-room-flow.test.ts
```

Run in `pi-sprouts-g6-build`:

```bash
npm run typecheck && npm run build:cloud && npm run build:mp-weixin
```

Expected:

- V2 room creation/start/submit succeeds.
- V1 room/start/submit fails with `UNSUPPORTED_STATE_VERSION`.
- Client and cloud produce identical validation outcomes for the shared fixture corpus.
- Neither local config file is staged.

**Continue when:**

- Contract tests and both builds pass.

**Stop and report when:**

- CloudBase requires a destructive migration of existing room documents.
- Runtime parity cannot be achieved with the approved numeric kernel.

- [ ] Write V2 and V1-rejection contract tests first.
- [ ] Add shared version guards and reason values.
- [ ] Upgrade room creation, start, watch handling, and submit.
- [ ] Build cloud and mini targets.
- [ ] Inspect staged paths for local config leakage.
- [ ] Commit as `feat: upgrade sprouts online rooms to vector v2`.

### Gate 7: Remove Pixel Geometry, Strengthen Invariants, and Promote Docs

**Goal:** Remove obsolete implementations, ensure architectural boundaries, and make V2 the documented long-term behavior.

**Files:**

- Delete obsolete grid, boundary attachment, fixed candidate path, and rule-clearance code left after earlier gates.
- Update all remaining tests and architecture checks.
- Modify `sprouts/README.md`, `sprouts/PROJECT.md`, and the superseded topology spec.

**Preconditions / Notes:**

- Search production code for all obsolete terms before deletion:
  `BOARD_WIDTH`, `BOARD_HEIGHT`, `NODE_CLEARANCE`, `STROKE_CLEARANCE`, `ENDPOINT_CLEARANCE`, `GRID_CELL_SIZE`, `GRID_SEARCH_LIMIT`, `findGridPath`, `directAndBentPaths`, `selfLoopPaths`, `boundary-attachment`.
- Visual values with similar meaning must live under `src/rendering`, not `src/rules`.
- Do not preserve compatibility exports for deleted pixel APIs unless an active Sprouts consumer still needs them; update that consumer instead.

**Verification:**

Run static search:

```bash
cd /Users/wuke/code/vikata/sprouts
rg -n "BOARD_(WIDTH|HEIGHT)|NODE_CLEARANCE|STROKE_CLEARANCE|ENDPOINT_CLEARANCE|GRID_(CELL_SIZE|SEARCH_LIMIT)|findGridPath|directAndBentPaths|selfLoopPaths|boundary-attachment" src/rules src/interaction cloudfunctions/src
```

Expected: no rule/AI/cloud matches. Rendering may use renamed screen-only constants.

Run in `pi-sprouts-g7-architecture`:

```bash
npm run test:architecture && npm run test:contracts && npm run test:integration
```

Expected: all pass.

**Continue when:**

- Obsolete rule paths are gone.
- README/PROJECT describe the actual V2 module boundaries, camera controls, and old-room rejection.

**Stop and report when:**

- An obsolete API has an external consumer outside `sprouts/`.

- [ ] Add or update invariance/architecture assertions before cleanup.
- [ ] Delete obsolete algorithms and exports.
- [ ] Move all visual constants into rendering.
- [ ] Update durable docs and mark the 2026-05-04 topology design superseded.
- [ ] Run architecture, contract, and integration suites.
- [ ] Commit cleanup as `refactor: remove pixel-based sprouts geometry`.
- [ ] Commit docs separately as `docs: document sprouts vector geometry v2`.

### Gate 8: Full Verification and Device Performance Gate

**Goal:** Prove the complete project builds, tests, starts quickly, and does not regress local/online play.

**Files:**

- No planned production changes.
- If verification exposes a defect, add the smallest failing regression test and fix only that defect.
- Store transient timings/status under `.pi/runs/...`; do not commit them as durable docs.

**Verification:**

Run full verification in `pi-sprouts-g8-verify`:

```bash
npm run verify
```

Expected:

- All Vitest suites pass.
- `vue-tsc --noEmit` passes.
- Cloud functions build.
- WeChat mini-program build succeeds.

Then run H5 in `pi-sprouts-g8-h5`:

```bash
npm run dev:h5
```

Manual/automated browser checks:

- Start/restart displays three nodes without blank delay.
- Pan/zoom/fit work while idle.
- Camera remains fixed while drawing.
- Line width and node size remain visually stable through zoom.
- Repelled preview equals the submitted curve.
- Human/AI game advances to end without stall.

WeChat developer-tool/device checks:

- First three nodes appear in approximately 100ms on an ordinary phone.
- Mounted component Canvas context still draws correctly.
- Pinch/pan and drawing gestures do not conflict.
- Local AI and configured online room flow both work.

Security/staging checks:

```bash
cd /Users/wuke/code/vikata
git diff --cached --name-only
git status --short -- sprouts
```

Expected: no local appid/envId files staged; no unrelated sibling-project changes.

**Continue when:**

- Full verification passes and device checks meet the approved behavior.

**Stop and report when:**

- The 100ms device target cannot be measured because no ordinary device/developer-tool environment is available; report automated evidence and leave this one acceptance item explicitly pending.
- Fixing a final failure requires expanding scope beyond this plan.

- [ ] Run `npm run verify` in tmux and inspect fresh output.
- [ ] Run H5 interaction checks.
- [ ] Run WeChat developer-tool/device checks when available.
- [ ] Confirm AI stress results and client/cloud parity.
- [ ] Inspect final diff, staged paths, and git status.
- [ ] Commit only bounded regression fixes, if any, using `fix:` commits.
- [ ] Record final evidence in the runner summary.

## Final Success Criteria

- `GameState V2` contains no board boundary, display width, hit radius, or derived topology.
- Each move is represented by two ideal vector edges split at an exact path location.
- Rules use robust zero-width geometry; near visual misses remain legal.
- Availability and winner are invariant under translation, rotation, and positive uniform scaling.
- Camera changes never affect rule outcomes.
- Initial nodes render before analysis/AI work and meet the approximately 100ms device target when measurable.
- Live soft repulsion is screen-stable and preview-identical.
- Every tested connectable pair has a validating face route.
- Seeded AI games do not terminate early or remain permanently on the AI turn.
- V2 clients/cloud agree; V1 rooms are explicitly rejected without migration.
- All tests, typecheck, cloud build, and mini-program build pass.
- Existing user Canvas-context changes are preserved.
- Local appid/envId changes and all sibling projects remain untouched.
