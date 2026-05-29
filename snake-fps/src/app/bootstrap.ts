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
import type { SnakeGameState, TickResult } from '../game/core/types';
import { KeyboardController } from '../game/input/keyboard';
import { GameSession } from '../game/state/session';
import { buildRenderFrame, getRenderAlpha } from '../render/three/animation';
import { SceneRenderer } from '../render/three/sceneRenderer';
import { HighScoreStore, type HighScoreSnapshot } from '../storage/highScore';
import { GameHud, type HudFeedbackState } from '../ui/hud';
import { Minimap } from '../ui/minimap';
import { GameOverlays } from '../ui/overlays';

interface LoopState {
  accumulatorMs: number;
  currentState: SnakeGameState;
  previousState: SnakeGameState;
  lastFrameTime: number;
}

interface FeedbackTimers {
  crashMs: number;
  eatMs: number;
  highScoreMs: number;
  speedMs: number;
  startMs: number;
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
  let animationFrameId = 0;

  const syncLoopState = () => {
    const snapshot = session.getState().game.getState();
    loopState.previousState = snapshot;
    loopState.currentState = snapshot;
    loopState.accumulatorMs = 0;
  };

  const syncUi = () => {
    const sessionState = session.getState();
    const gameState = sessionState.game.getState();
    hud.update(gameState, sessionState.phase, highScore, getHudFeedback(feedback));
    minimap.render(buildMinimapSnapshot(gameState, { gridSize: DEFAULT_GRID_SIZE }));
    overlays.update({ phase: sessionState.phase, gameState, highScore });
  };

  const startNewRound = () => {
    session.restart();
    syncLoopState();
    primeStartFeedback(feedback);
    sound.playStart();
    syncUi();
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
    },
  });

  const handleResize = () => renderer.resize(win.innerWidth, win.innerHeight);
  const stop = () => {
    win.cancelAnimationFrame(animationFrameId);
    keyboard.dispose();
    win.removeEventListener('resize', handleResize);
    renderer.dispose();
  };

  win.addEventListener('resize', handleResize);
  handleResize();
  syncUi();
  loopState.lastFrameTime = win.performance.now();

  const renderFrame = (timestamp: number) => {
    const deltaMs = Math.min(100, timestamp - loopState.lastFrameTime);
    loopState.lastFrameTime = timestamp;
    advanceLoop(loopState, session, deltaMs, (result) => {
      handleTickResult(result, feedback, sound);
    });
    decayFeedback(feedback, deltaMs);
    ({ highScore, lastPhase } = updateHighScore(highScoreStore, session, highScore, lastPhase, feedback));
    syncUi();

    renderer.render(
      buildRenderFrame(
        loopState.previousState,
        loopState.currentState,
        getFrameAlpha(loopState, session),
        {
          predictionPath: buildForwardPrediction(loopState.currentState, {
            gridSize: DEFAULT_GRID_SIZE,
          }),
        },
      ),
      deltaMs / 1000,
      timestamp / 1000,
      getSceneFeedback(feedback),
    );

    animationFrameId = win.requestAnimationFrame(renderFrame);
  };

  animationFrameId = win.requestAnimationFrame(renderFrame);
  import.meta.hot?.dispose(stop);
}

function createLoopState(session: GameSession): LoopState {
  const initialState = session.getState().game.getState();

  return {
    accumulatorMs: 0,
    currentState: initialState,
    previousState: initialState,
    lastFrameTime: 0,
  };
}

function createFeedbackTimers(): FeedbackTimers {
  return {
    crashMs: 0,
    eatMs: 0,
    highScoreMs: 0,
    speedMs: 0,
    startMs: 0,
  };
}

function advanceLoop(
  loopState: LoopState,
  session: GameSession,
  deltaMs: number,
  onTick: (result: TickResult) => void,
): void {
  if (session.getState().phase !== 'running') {
    return;
  }

  loopState.accumulatorMs += deltaMs;

  while (loopState.accumulatorMs >= loopState.currentState.tickMs) {
    loopState.accumulatorMs -= loopState.currentState.tickMs;
    loopState.previousState = loopState.currentState;
    const result = session.tick();
    loopState.currentState = session.getState().game.getState();

    if (result) {
      onTick(result);
    }

    if (session.getState().phase !== 'running') {
      loopState.accumulatorMs = 0;
      break;
    }
  }
}

function handleTickResult(
  result: TickResult,
  feedback: FeedbackTimers,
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

function getFrameAlpha(loopState: LoopState, session: GameSession): number {
  if (session.getState().phase !== 'running') {
    return 1;
  }

  return getRenderAlpha(loopState.accumulatorMs, loopState.currentState.tickMs);
}

function updateHighScore(
  highScoreStore: HighScoreStore,
  session: GameSession,
  currentHighScore: HighScoreSnapshot,
  lastPhase: ReturnType<GameSession['getState']>['phase'],
  feedback: FeedbackTimers,
): {
  highScore: HighScoreSnapshot;
  lastPhase: ReturnType<GameSession['getState']>['phase'];
} {
  const phase = session.getState().phase;

  if (phase === 'game-over' && lastPhase !== 'game-over') {
    const nextHighScore = highScoreStore.commit(session.getState().game.getState().score);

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

function decayFeedback(feedback: FeedbackTimers, deltaMs: number): void {
  feedback.startMs = Math.max(0, feedback.startMs - deltaMs);
  feedback.eatMs = Math.max(0, feedback.eatMs - deltaMs);
  feedback.speedMs = Math.max(0, feedback.speedMs - deltaMs);
  feedback.highScoreMs = Math.max(0, feedback.highScoreMs - deltaMs);
  feedback.crashMs = Math.max(0, feedback.crashMs - deltaMs);
}

function primeStartFeedback(feedback: FeedbackTimers): void {
  feedback.startMs = START_FEEDBACK_MS;
  feedback.crashMs = 0;
  feedback.eatMs = 0;
  feedback.speedMs = 0;
}

function getHudFeedback(feedback: FeedbackTimers): HudFeedbackState {
  return {
    scorePulse: feedback.eatMs > 0,
    speedPulse: feedback.speedMs > 0,
    highScorePulse: feedback.highScoreMs > 0,
  };
}

function getSceneFeedback(feedback: FeedbackTimers): {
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
