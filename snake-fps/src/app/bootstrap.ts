import { SoundController } from '../audio/sound';
import {
  CRASH_FEEDBACK_MS,
  DEFAULT_GRID_SIZE,
  DEFAULT_INITIAL_SNAKE,
  EAT_FEEDBACK_MS,
  SPEED_FEEDBACK_MS,
  START_FEEDBACK_MS,
} from '../game/core/constants';
import { buildForwardPrediction, buildMinimapSnapshot } from '../game/core/perception';
import { SnakeGame } from '../game/core/snakeGame';
import type { GridPosition, SnakeGameState, TickResult } from '../game/core/types';
import { KeyboardController } from '../game/input/keyboard';
import { TouchController } from '../game/input/touch';
import { GameSession, type SessionPhase } from '../game/state/session';
import { type RenderFeedbackTimers, shouldKeepAnimating } from './renderLoopPolicy';
import { buildRenderFrame, getRenderAlpha } from '../render/three/animation';
import { SceneRenderer } from '../render/three/sceneRenderer';
import { HighScoreStore, type HighScoreSnapshot } from '../storage/highScore';
import { GameHud, type HudFeedbackState } from '../ui/hud';
import { Minimap } from '../ui/minimap';
import { GameOverlays } from '../ui/overlays';
import { TouchControls } from '../ui/touch-controls';

interface LoopState {
  accumulatorMs: number;
  currentState: SnakeGameState;
  previousState: SnakeGameState;
  lastFrameTime: number;
  predictionPath: GridPosition[];
}

// 移动端检测：基于触摸能力和 UA
function isMobileDevice(win: Window): boolean {
  if ('ontouchstart' in win || navigator.maxTouchPoints > 0) return true;
  const ua = navigator.userAgent || '';
  return /mobile|android|iphone|ipad|ipod|webos/i.test(ua);
}

export function bootstrap(doc: Document = document, win: Window = window): void {
  const canvas = getRequiredElement<HTMLCanvasElement>(doc, '#scene-canvas');
  const minimapCanvas = getRequiredElement<HTMLCanvasElement>(doc, '#minimap-canvas');
  const session = new GameSession(createSessionGame);
  const renderer = new SceneRenderer(canvas, DEFAULT_GRID_SIZE);
  const hud = new GameHud(doc);
  const minimap = new Minimap(minimapCanvas);
  const overlays = new GameOverlays(doc);
  const highScoreStore = new HighScoreStore();
  const sound = new SoundController();
  const loopState = createLoopState(session);
  const feedback = createFeedbackTimers();
  let highScore = highScoreStore.read();
  let lastPhase = session.getState().phase;
  let animationFrameId: number | null = null;

  const syncUi = () => {
    const phase = session.getState().phase;
    hud.update(loopState.currentState, phase, highScore, getHudFeedback(feedback));
    minimap.render(buildMinimapSnapshot(loopState.currentState, { gridSize: DEFAULT_GRID_SIZE }));
    overlays.update({ phase, gameState: loopState.currentState, highScore, isMobile: mobile });
  };

  const ensureAnimationFrame = (resetClock = false) => {
    if (animationFrameId !== null) {
      return;
    }

    if (resetClock) {
      loopState.lastFrameTime = win.performance.now();
    }

    animationFrameId = win.requestAnimationFrame((timestamp) => {
      animationFrameId = null;
      renderFrame(timestamp);
    });
  };

  const syncLoopState = () => {
    const snapshot = session.getState().game.getState();
    replaceLoopState(loopState, snapshot);
    loopState.accumulatorMs = 0;
  };

  const startNewRound = () => {
    session.restart();
    syncLoopState();
    primeStartFeedback(feedback);
    sound.playStart();
    syncUi();
    ensureAnimationFrame(true);
  };

  const applyPrimaryAction = () => {
    sound.unlock();
    const phase = session.getState().phase;

    if (phase === 'ready') {
      session.start();
      syncLoopState();
      primeStartFeedback(feedback);
      sound.playStart();
      syncUi();
      ensureAnimationFrame(true);
      return;
    }

    if (phase === 'paused' || phase === 'game-over') {
      startNewRound();
    }
  };

  const keyboard = new KeyboardController({
    target: win,
    onTurn: (turn) => session.queueTurn(turn),
    onPrimaryAction: applyPrimaryAction,
    onPauseToggle: () => {
      sound.unlock();
      session.togglePause();
      syncUi();
      ensureAnimationFrame(true);
    },
  });

  const mobile = isMobileDevice(win);

  const touch = new TouchController({
    target: win,
    onTurn: (turn) => session.queueTurn(turn),
    noSwipe: mobile,
  });

  const touchControls = new TouchControls(doc, {
    onPrimaryAction: applyPrimaryAction,
    onPauseToggle: () => {
      sound.unlock();
      session.togglePause();
      syncUi();
      ensureAnimationFrame(true);
    },
  });



  const overlayButtons = Array.from(doc.querySelectorAll('[data-role="overlay-primary-action"]'));
  overlayButtons.forEach((btn) => {
    btn.addEventListener('click', (event) => {
      event.preventDefault();
      applyPrimaryAction();
    });
  });

  const handleResize = () => {
    renderer.resize(win.innerWidth, win.innerHeight);
    ensureAnimationFrame(true);
  };

  const stop = () => {
    if (animationFrameId !== null) {
      win.cancelAnimationFrame(animationFrameId);
    }

    keyboard.dispose();
    touch.dispose();
    touchControls.dispose();
    win.removeEventListener('resize', handleResize);
    renderer.dispose();
  };

  const renderFrame = (timestamp: number) => {
    const deltaMs = Math.min(100, Math.max(0, timestamp - loopState.lastFrameTime));
    const previousHudFeedback = getHudFeedback(feedback);
    loopState.lastFrameTime = timestamp;

    const stateChanged = advanceLoop(loopState, session, deltaMs, (result) => {
      handleTickResult(result, feedback, sound);
    });

    decayFeedback(feedback, deltaMs);
    ({ highScore, lastPhase } = updateHighScore(
      highScoreStore,
      session.getState().phase,
      loopState.currentState,
      highScore,
      lastPhase,
      feedback,
    ));

    const nextHudFeedback = getHudFeedback(feedback);

    if (stateChanged || didHudFeedbackChange(previousHudFeedback, nextHudFeedback)) {
      syncUi();
    }

    renderer.render(
      buildRenderFrame(
        loopState.previousState,
        loopState.currentState,
        getFrameAlpha(loopState, session.getState().phase),
        { predictionPath: loopState.predictionPath },
      ),
      deltaMs / 1000,
      timestamp / 1000,
      getSceneFeedback(feedback),
    );

    if (shouldKeepAnimating(session.getState().phase, feedback)) {
      ensureAnimationFrame();
    }
  };

  win.addEventListener('resize', handleResize);
  handleResize();
  syncUi();
  ensureAnimationFrame(true);
  import.meta.hot?.dispose(stop);
}

function createLoopState(session: GameSession): LoopState {
  const initialState = session.getState().game.getState();

  return {
    accumulatorMs: 0,
    currentState: initialState,
    previousState: initialState,
    lastFrameTime: 0,
    predictionPath: buildPredictionPath(initialState),
  };
}

function createFeedbackTimers(): RenderFeedbackTimers {
  return {
    crashMs: 0,
    eatMs: 0,
    highScoreMs: 0,
    speedMs: 0,
    startMs: 0,
  };
}

function replaceLoopState(loopState: LoopState, state: SnakeGameState): void {
  loopState.previousState = state;
  loopState.currentState = state;
  loopState.predictionPath = buildPredictionPath(state);
}

function buildPredictionPath(state: SnakeGameState): GridPosition[] {
  return buildForwardPrediction(state, { gridSize: DEFAULT_GRID_SIZE });
}

function advanceLoop(
  loopState: LoopState,
  session: GameSession,
  deltaMs: number,
  onTick: (result: TickResult) => void,
): boolean {
  if (session.getState().phase !== 'running') {
    return false;
  }

  let stateChanged = false;
  loopState.accumulatorMs += deltaMs;

  while (loopState.accumulatorMs >= loopState.currentState.tickMs) {
    loopState.accumulatorMs -= loopState.currentState.tickMs;
    loopState.previousState = loopState.currentState;
    const result = session.tick();
    loopState.currentState = session.getState().game.getState();
    loopState.predictionPath = buildPredictionPath(loopState.currentState);
    stateChanged = true;

    if (result) {
      onTick(result);
    }

    if (session.getState().phase !== 'running') {
      loopState.accumulatorMs = 0;
      break;
    }
  }

  return stateChanged;
}

function handleTickResult(
  result: TickResult,
  feedback: RenderFeedbackTimers,
  sound: SoundController,
): void {
  if (result.ateFood) {
    feedback.eatMs = EAT_FEEDBACK_MS;
    sound.playEat();
  }

  if (result.speedIncreased) {
    feedback.speedMs = SPEED_FEEDBACK_MS;
  }

  if (result.status === 'dead') {
    feedback.crashMs = CRASH_FEEDBACK_MS;
    sound.playCrash();
  }
}

function getFrameAlpha(loopState: LoopState, phase: SessionPhase): number {
  if (phase !== 'running') {
    return 1;
  }

  return getRenderAlpha(loopState.accumulatorMs, loopState.currentState.tickMs);
}

function updateHighScore(
  highScoreStore: HighScoreStore,
  phase: SessionPhase,
  currentState: SnakeGameState,
  currentHighScore: HighScoreSnapshot,
  lastPhase: SessionPhase,
  feedback: RenderFeedbackTimers,
): {
  highScore: HighScoreSnapshot;
  lastPhase: SessionPhase;
} {
  if (phase === 'game-over' && lastPhase !== 'game-over') {
    const nextHighScore = highScoreStore.commit(currentState.score);

    if (nextHighScore.value > currentHighScore.value) {
      feedback.highScoreMs = SPEED_FEEDBACK_MS;
    }

    return {
      highScore: nextHighScore,
      lastPhase: phase,
    };
  }

  return {
    highScore: currentHighScore,
    lastPhase: phase,
  };
}

function decayFeedback(feedback: RenderFeedbackTimers, deltaMs: number): void {
  feedback.startMs = Math.max(0, feedback.startMs - deltaMs);
  feedback.eatMs = Math.max(0, feedback.eatMs - deltaMs);
  feedback.speedMs = Math.max(0, feedback.speedMs - deltaMs);
  feedback.highScoreMs = Math.max(0, feedback.highScoreMs - deltaMs);
  feedback.crashMs = Math.max(0, feedback.crashMs - deltaMs);
}

function primeStartFeedback(feedback: RenderFeedbackTimers): void {
  feedback.startMs = START_FEEDBACK_MS;
  feedback.crashMs = 0;
  feedback.eatMs = 0;
  feedback.speedMs = 0;
  feedback.highScoreMs = 0;
}

function getHudFeedback(feedback: RenderFeedbackTimers): HudFeedbackState {
  return {
    scorePulse: feedback.eatMs > 0,
    speedPulse: feedback.speedMs > 0,
    highScorePulse: feedback.highScoreMs > 0,
  };
}

function didHudFeedbackChange(
  previous: HudFeedbackState,
  next: HudFeedbackState,
): boolean {
  return (
    previous.scorePulse !== next.scorePulse ||
    previous.speedPulse !== next.speedPulse ||
    previous.highScorePulse !== next.highScorePulse
  );
}

function getSceneFeedback(feedback: RenderFeedbackTimers): {
  crashPulse: number;
  eatPulse: number;
  startPulse: number;
} {
  return {
    startPulse: normalizeFeedback(feedback.startMs, START_FEEDBACK_MS),
    eatPulse: normalizeFeedback(feedback.eatMs, EAT_FEEDBACK_MS),
    crashPulse: normalizeFeedback(feedback.crashMs, CRASH_FEEDBACK_MS),
  };
}

function normalizeFeedback(value: number, duration: number): number {
  if (duration <= 0) {
    return 0;
  }

  return Math.min(1, value / duration);
}

function createSessionGame(): SnakeGame {
  const head = DEFAULT_INITIAL_SNAKE[0];

  return new SnakeGame({
    gridSize: DEFAULT_GRID_SIZE,
    initialFood: { x: head.x, y: head.y - 2 },
  });
}

function getRequiredElement<T extends Element>(
  doc: Document,
  selector: string,
): T {
  const element = doc.querySelector<T>(selector);

  if (!element) {
    throw new Error(`Missing required element: ${selector}`);
  }

  return element;
}
