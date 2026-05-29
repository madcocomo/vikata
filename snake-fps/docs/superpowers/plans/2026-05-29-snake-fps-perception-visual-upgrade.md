# Snake FPS Perception & Visual Upgrade Implementation Plan

> **Execution model:** This plan is designed for a single continuous executor. Start it with `/run-plan <plan-file>` after approval. The runner creates task branches for the touched repo(s), keeps status in `.pi/runs/...`, and only stops early for explicit stop conditions.

**Goal:** Implement a forward-biased local minimap, straight-ahead ground prediction line, snake-like head silhouette, and restrained eat animation in `snake-fps` without changing movement, scoring, or collision rules.

**Architecture:** Add a pure perception layer in `src/game/core/perception.ts` that derives forward radar visibility and straight-line future cells from `SnakeGameState`. Feed that data into `src/ui/minimap.ts` and Three.js rendering, then replace the generic cube head with a small procedural rig plus a lightweight prediction-line object while reusing existing `eatPulse` / `startPulse` / `crashPulse` timing.

**Tech Stack:** TypeScript, Vite, Three.js, Vitest.

**Repo Scope:** Single repo (`/Users/wuke/code/vikata`), but this plan is strictly limited to the `snake-fps/` subtree. Do not read or modify sibling projects under `vikata/`.

---

## File Structure / Responsibility Map

### Production files
- Create: `snake-fps/src/game/core/perception.ts` — pure helpers and local types for forward prediction and forward-biased minimap visibility.
- Modify: `snake-fps/src/app/bootstrap.ts` — compute per-frame prediction data and pass it into render-frame construction.
- Modify: `snake-fps/src/render/three/animation.ts` — extend `RenderFrame` to carry prediction-path data while keeping interpolation responsibilities intact.
- Modify: `snake-fps/src/ui/minimap.ts` — replace whole-board scaling with forward-biased local radar drawing driven by `perception.ts`.
- Create: `snake-fps/src/render/three/predictionLine.ts` — Three.js line object that renders the subtle straight-ahead ground path.
- Create: `snake-fps/src/render/three/snakeHeadRig.ts` — procedural head group (oval head, side eyes, short tongue) with eat-pulse pose updates.
- Create: `snake-fps/src/render/three/snakeBodyWave.ts` — pure helper for front-segment swallow-wave transforms.
- Modify: `snake-fps/src/render/three/worldMeshes.ts` — own/update/dispose the prediction line, replace the cube head with `SnakeHeadRig`, and apply swallow-wave motion to front body segments.
- Modify: `snake-fps/README.md` — document the local minimap behavior, prediction line, and upgraded snake presentation after the feature ships.

### Test files
- Create: `snake-fps/tests/game/perception.test.ts` — covers directional prediction, wall/self truncation, and forward-biased radar visibility.
- Create: `snake-fps/tests/render/animation.test.ts` — covers render-frame prediction-path threading and dead-state hiding behavior.
- Create: `snake-fps/tests/render/predictionLine.test.ts` — covers empty-path hiding, geometry updates, and forward-offset start behavior.
- Create: `snake-fps/tests/render/snakeHeadRig.test.ts` — covers neutral vs eat-pulse head pose updates.
- Create: `snake-fps/tests/render/snakeBodyWave.test.ts` — covers strong-on-front / fast-decay body-wave math.

### Docs / config
- Modify: `snake-fps/README.md` — update the feature list and player-facing descriptions.

---

### Gate 1: Build and verify the pure perception layer

**Goal:**
- Introduce the new forward-space math in one place so both minimap and 3D rendering consume the same tested behavior.

**Files:**
- Create: `snake-fps/src/game/core/perception.ts`
- Test: `snake-fps/tests/game/perception.test.ts`

**Preconditions / Notes:**
- Keep all directional / coordinate / visibility branching here; `minimap.ts` and Three.js code should stay as thin consumers.
- Prefer a small public API such as:
  - `buildForwardPrediction(state, maxSteps?)`
  - `buildMinimapSnapshot(state, options?)`
- Keep the default window aligned with the approved design: front-biased, roughly `forward=6`, `side=3`, `rear=1`.
- Use existing core types where possible; add local exported types in `perception.ts` only when needed for clarity.

**Verification:**
- Run: `cd snake-fps && npm run test -- --run tests/game/perception.test.ts`
- Expected: RED first for missing helpers / wrong visibility assumptions, then PASS once helper implementation is complete.

**Continue when:**
- Tests cover all four headings.
- Prediction truncates before walls and body collisions.
- Minimap visibility excludes rear/side-out-of-range objects and includes forward-visible targets.
- The targeted test command passes cleanly.

**Stop and report when:**
- Implementing the approved window requires changing core game rules or `SnakeGameState` shape.
- A valid implementation forces a different radar shape than the approved forward-biased local view.
- You need product judgment on a new visibility rule not covered by the spec.

- [ ] Step 1: Write the failing tests in `tests/game/perception.test.ts` for directional prediction, wall/self truncation, and forward-biased visibility.
- [ ] Step 2: Run `cd snake-fps && npm run test -- --run tests/game/perception.test.ts` and confirm the failures are the expected RED state.
- [ ] Step 3: Implement the smallest `perception.ts` API that satisfies those tests.
- [ ] Step 4: Re-run the targeted test command until it passes.
- [ ] Step 5: Commit a checkpoint on the task branch if the executor wants a recovery point before touching rendering files.

### Gate 2: Thread prediction data into the render pipeline and minimap

**Goal:**
- Wire the tested perception data into the UI and render-frame pipeline without duplicating the math.

**Files:**
- Modify: `snake-fps/src/app/bootstrap.ts`
- Modify: `snake-fps/src/render/three/animation.ts`
- Modify: `snake-fps/src/ui/minimap.ts`
- Test: `snake-fps/tests/render/animation.test.ts`

**Preconditions / Notes:**
- Keep `SnakeGame` and `GameSession` untouched.
- `buildRenderFrame()` should become the single place where render-only state is assembled; use it to carry the forward prediction path into Three.js.
- Hide prediction data when `currentState.status === 'dead'`; paused-but-alive rounds should keep the last useful prediction line.
- In `minimap.ts`, remove whole-board scaling logic; keep the head anchored low in the canvas and render only the snapshot returned by `perception.ts`.
- Do not add new coordinate math branches in `minimap.ts`; if new geometry logic appears, move it back into `perception.ts` and cover it there.

**Verification:**
- Run: `cd snake-fps && npm run test -- --run tests/game/perception.test.ts tests/render/animation.test.ts`
- Expected: PASS for both suites, showing the render frame carries the right prediction data and dead-state hiding behavior.

**Continue when:**
- `RenderFrame` includes prediction-path data.
- Dead frames produce no visible prediction path.
- `minimap.ts` consumes the perception snapshot rather than full-grid scaling math.
- The targeted test command passes cleanly.

**Stop and report when:**
- Wiring the render frame requires changing session phases, tick flow, or other approved runtime behavior.
- The minimap becomes dependent on DOM/canvas-only math that cannot be exercised through the perception tests.

- [ ] Step 1: Write the failing tests in `tests/render/animation.test.ts` for render-frame prediction threading and dead-state hiding.
- [ ] Step 2: Run `cd snake-fps && npm run test -- --run tests/game/perception.test.ts tests/render/animation.test.ts` and confirm RED for the new animation test.
- [ ] Step 3: Extend `animation.ts` and `bootstrap.ts` with the minimal prediction-path plumbing required to satisfy the test.
- [ ] Step 4: Refactor `minimap.ts` to draw from `perception.ts` output while keeping the canvas API usage simple.
- [ ] Step 5: Re-run the targeted test command until it passes.

### Gate 3: Add the subtle 3D forward prediction line

**Goal:**
- Render a thin, low-distraction ground prediction line that starts just ahead of the head and stops at the first blocked cell.

**Files:**
- Create: `snake-fps/src/render/three/predictionLine.ts`
- Modify: `snake-fps/src/render/three/worldMeshes.ts`
- Test: `snake-fps/tests/render/predictionLine.test.ts`

**Preconditions / Notes:**
- Prefer `THREE.BufferGeometry` + `THREE.Line` before reaching for heavier meshes or shaders.
- The line should sit slightly above the floor to avoid z-fighting.
- Start the rendered line at least half a cell ahead of the head so it does not cover the snake face.
- Keep styling subtle: thin, semi-transparent, bright enough to read, not bright enough to dominate the scene.
- `WorldMeshes` should own one prediction-line instance and update/dispose it together with the rest of the world objects.

**Verification:**
- Run: `cd snake-fps && npm run test -- --run tests/render/predictionLine.test.ts tests/render/animation.test.ts`
- Expected: PASS for empty-path hiding, geometry updates, and forward-offset behavior.

**Continue when:**
- Empty or dead prediction paths hide the line.
- Non-empty paths update the geometry without runtime errors.
- The start point is offset ahead of the head instead of starting inside it.
- The targeted test command passes cleanly.

**Stop and report when:**
- Achieving the approved style would require new rendering dependencies, post-processing, or shader work outside the current stack.
- The line cannot stay visually subtle without conflicting with the current floor/grid readability.

- [ ] Step 1: Write the failing tests in `tests/render/predictionLine.test.ts` for hide/show behavior and forward-offset geometry.
- [ ] Step 2: Run `cd snake-fps && npm run test -- --run tests/render/predictionLine.test.ts tests/render/animation.test.ts` and confirm RED for the new line test.
- [ ] Step 3: Implement `predictionLine.ts` with the smallest update API needed by `worldMeshes.ts`.
- [ ] Step 4: Update `worldMeshes.ts` to create, update, and dispose the line instance.
- [ ] Step 5: Re-run the targeted test command until it passes.

### Gate 4: Replace the cube head and add the restrained eat animation

**Goal:**
- Make the snake read as a snake from the existing follow camera by replacing the cube head and adding a subtle swallow-wave response on the front body segments.

**Files:**
- Create: `snake-fps/src/render/three/snakeHeadRig.ts`
- Create: `snake-fps/src/render/three/snakeBodyWave.ts`
- Modify: `snake-fps/src/render/three/worldMeshes.ts`
- Test: `snake-fps/tests/render/snakeHeadRig.test.ts`
- Test: `snake-fps/tests/render/snakeBodyWave.test.ts`

**Preconditions / Notes:**
- Build the head from Three.js primitives already available in the project; do not introduce external assets or model-loading.
- Target the approved play-camera silhouette: elongated oval head, slightly protruding side eyes, short visible tongue.
- `snakeHeadRig.ts` should expose a small, testable update surface (for example, a group plus an `update()` method that consumes point, heading, and `eatPulse`).
- `snakeBodyWave.ts` should keep the swallow response strongest on the first few segments and decay quickly after segment 4.
- Keep camera code untouched unless a manual smoke check shows unavoidable clipping; if camera changes become necessary, stop and report.

**Verification:**
- Run: `cd snake-fps && npm run test -- --run tests/render/snakeHeadRig.test.ts tests/render/snakeBodyWave.test.ts`
- Expected: PASS for neutral vs eat-pulse head pose changes and decaying front-segment body-wave math.

**Continue when:**
- `worldMeshes.ts` no longer renders the first snake segment as a generic body cube.
- The head rig has distinct neutral and eat-pulse poses.
- Body-wave math is strongest on the front segments and quickly fades toward the tail.
- The targeted test command passes cleanly.

**Stop and report when:**
- The approved silhouette still cannot read as a snake from the existing camera without changing the camera contract.
- There is a product choice between two materially different head silhouettes or animation strengths not covered by the spec.

- [ ] Step 1: Write the failing tests in `tests/render/snakeHeadRig.test.ts` and `tests/render/snakeBodyWave.test.ts` for pose changes and decaying wave strength.
- [ ] Step 2: Run `cd snake-fps && npm run test -- --run tests/render/snakeHeadRig.test.ts tests/render/snakeBodyWave.test.ts` and confirm RED for the new behavior.
- [ ] Step 3: Implement `snakeHeadRig.ts` and `snakeBodyWave.ts` with the smallest API that satisfies the tests.
- [ ] Step 4: Refactor `worldMeshes.ts` to use the new head rig, remove the cube-head path, and apply the swallow wave to the front body segments during `eatPulse`.
- [ ] Step 5: Re-run the targeted test command until it passes.

### Gate 5: Full integration verification and documentation promotion

**Goal:**
- Prove the feature works end-to-end in code and in the running game, then promote the durable user-facing behavior into the project README.

**Files:**
- Modify: `snake-fps/README.md`
- Verify: previously touched production and test files

**Preconditions / Notes:**
- Follow the project rule for long-running processes: use `tmux`, not shell backgrounding.
- Use a project-prefixed session name, e.g. `vikata-snake-fps-dev`.
- Manual smoke checks are required here because the acceptance criteria include visual readability from the actual play camera.

**Verification:**
- Run: `cd snake-fps && npm run test -- --run`
- Expected: PASS for the full Vitest suite.
- Run: `cd snake-fps && npm run build`
- Expected: TypeScript check passes and Vite build exits 0.
- Run (manual smoke server):
  - `tmux has-session -t vikata-snake-fps-dev 2>/dev/null && tmux kill-session -t vikata-snake-fps-dev || true`
  - `tmux new-session -d -s vikata-snake-fps-dev "cd /Users/wuke/code/vikata/snake-fps && zsh -lc 'source \"$HOME/.zshrc\" && npm run dev'"`
- Expected manual smoke outcomes in the browser:
  - The minimap shows only local, forward-biased information.
  - The prediction line is visible but subtle, and shortens near imminent wall/body collisions.
  - The prediction line is gone after death.
  - From the default camera, the head reads as oval head + side eyes + short tongue.
  - Eating food causes a restrained head lunge/nod plus a short front-segment swallow wave.
- Cleanup after manual smoke:
  - `tmux kill-session -t vikata-snake-fps-dev`

**Continue when:**
- Full tests pass.
- Build passes.
- Manual smoke check confirms the approved visual/readability goals.
- `README.md` reflects the shipped behavior.

**Stop and report when:**
- Full verification still fails after one bounded local fix attempt.
- Manual smoke check reveals a product-level tradeoff between radar readability and information starvation.
- The prediction line dominates the scene or the head silhouette is still unreadable from the play camera.

- [ ] Step 1: Run the full test suite and confirm all tests pass.
- [ ] Step 2: Run the production build and confirm it succeeds.
- [ ] Step 3: Start the dev server in `tmux`, open the game, and perform the manual smoke checks listed above.
- [ ] Step 4: Update `README.md` so the feature list and behavior description match the shipped implementation.
- [ ] Step 5: Re-run `cd snake-fps && npm run test -- --run && npm run build` after the README update as a fresh final verification.
- [ ] Step 6: Kill the `tmux` dev session before reporting completion.
