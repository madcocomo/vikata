import type { SnakeGameState } from '../game/core/types';
import type { SessionPhase } from '../game/state/session';
import type { HighScoreSnapshot } from '../storage/highScore';

export interface HudFeedbackState {
  scorePulse: boolean;
  speedPulse: boolean;
  highScorePulse: boolean;
}

export class GameHud {
  private readonly scoreValue: HTMLElement;
  private readonly lengthValue: HTMLElement;
  private readonly speedValue: HTMLElement;
  private readonly highScoreValue: HTMLElement;
  private readonly statusHint: HTMLElement;

  constructor(private readonly doc: Document = document) {
    this.scoreValue = this.getRequiredElement('[data-role="score"]');
    this.lengthValue = this.getRequiredElement('[data-role="length"]');
    this.speedValue = this.getRequiredElement('[data-role="speed"]');
    this.highScoreValue = this.getRequiredElement('[data-role="high-score"]');
    this.statusHint = this.getRequiredElement('[data-role="status-hint"]');
  }

  update(
    gameState: SnakeGameState,
    phase: SessionPhase,
    highScore: HighScoreSnapshot,
    feedback: HudFeedbackState,
  ): void {
    this.scoreValue.textContent = String(gameState.score);
    this.lengthValue.textContent = String(gameState.snake.length);
    this.speedValue.textContent = `${(1000 / gameState.tickMs).toFixed(1)} 格/秒`;
    this.highScoreValue.textContent = highScore.available
      ? String(highScore.value)
      : `${highScore.value}（本次）`;
    this.statusHint.textContent = describeStatusHint(phase);
    this.scoreValue.classList.toggle('stat-value--pulse', feedback.scorePulse);
    this.speedValue.classList.toggle('stat-value--pulse', feedback.speedPulse);
    this.highScoreValue.classList.toggle('stat-value--pulse', feedback.highScorePulse);
  }

  private getRequiredElement(selector: string): HTMLElement {
    const element = this.doc.querySelector<HTMLElement>(selector);

    if (!element) {
      throw new Error(`Missing HUD element: ${selector}`);
    }

    return element;
  }
}

function describeStatusHint(phase: SessionPhase): string {
  switch (phase) {
    case 'ready':
      return 'Space 开始 · A/D 或 ←/→ 转向 · Esc 暂停';
    case 'paused':
      return '已暂停 · Esc 继续 · Space 重开';
    case 'game-over':
      return '已失败 · Space 重开';
    default:
      return 'A/D 或 ←/→ 转向 · Esc 暂停 · 多吃食物会加速';
  }
}
