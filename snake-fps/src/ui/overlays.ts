import type { SnakeGameState } from '../game/core/types';
import type { SessionPhase } from '../game/state/session';
import type { HighScoreSnapshot } from '../storage/highScore';

export interface OverlayModel {
  phase: SessionPhase;
  gameState: SnakeGameState;
  highScore: HighScoreSnapshot;
  isMobile?: boolean;
}

export class GameOverlays {
  private readonly root: HTMLElement;
  private readonly card: HTMLElement;
  private readonly kicker: HTMLElement;
  private readonly title: HTMLElement;
  private readonly message: HTMLElement;
  private readonly messageMobile: HTMLElement | null;
  private readonly summary: HTMLElement;

  constructor(private readonly doc: Document = document) {
    this.root = this.getRequiredElement('[data-role="overlay"]');
    this.card = this.getRequiredElement('.overlay-card');
    this.kicker = this.getRequiredElement('[data-role="overlay-kicker"]');
    this.title = this.getRequiredElement('[data-role="overlay-title"]');
    this.message = this.getRequiredElement('[data-role="overlay-message"]');
    this.messageMobile = this.doc.querySelector('[data-role="overlay-message-mobile"]');
    this.summary = this.getRequiredElement('[data-role="overlay-summary"]');
  }

  update(model: OverlayModel): void {
    this.root.dataset.phase = model.phase;
    this.card.classList.toggle('overlay-card--danger', model.phase === 'game-over');

    if (model.phase === 'running') {
      this.root.classList.add('is-hidden');
      return;
    }

    const content = describeOverlay(model);
    this.root.classList.remove('is-hidden');
    this.kicker.textContent = content.kicker;
    this.title.textContent = content.title;
    this.message.textContent = content.message;
    if (this.messageMobile) {
      this.messageMobile.textContent = content.messageMobile;
    }
    this.summary.textContent = content.summary;
  }

  private getRequiredElement(selector: string): HTMLElement {
    const element = this.doc.querySelector<HTMLElement>(selector);

    if (!element) {
      throw new Error(`Missing overlay element: ${selector}`);
    }

    return element;
  }
}

function describeOverlay(model: OverlayModel): {
  kicker: string;
  title: string;
  message: string;
  messageMobile: string;
  summary: string;
} {
  const highScoreLabel = model.highScore.available
    ? `最高分 ${model.highScore.value}`
    : `本次最高 ${model.highScore.value}`;

  switch (model.phase) {
    case 'ready':
      return {
        kicker: 'Snake FPS',
        title: '第一人称 3D 贪吃蛇',
        message: '点击「开始游戏」按钮或按 Space 开始',
        messageMobile: model.isMobile
          ? '点击「开始游戏」按钮或点击屏幕开始 · 点击屏幕两侧左右转'
          : '点击「开始游戏」按钮或按 Space 开始',
        summary: `目标：在开放平面里持续吃食物，别撞墙，也别撞到自己。${highScoreLabel}`,
      };
    case 'paused':
      return {
        kicker: 'Paused',
        title: '游戏已暂停',
        message: '按 Esc 继续当前这局，或按 Space 立刻重开。',
        messageMobile: model.isMobile
          ? '点击屏幕暂停 · 点击屏幕两侧左右转'
          : '按 Esc 继续当前这局，或按 Space 立刻重开。',
        summary: `当前分数 ${model.gameState.score} · 长度 ${model.gameState.snake.length} · ${highScoreLabel}`,
      };
    case 'game-over':
      return {
        kicker: 'Game Over',
        title: model.gameState.deathReason === 'self' ? '撞上了自己' : '撞上了边界',
        message: '点击「开始游戏」按钮或按 Space 快速重开。',
        messageMobile: model.isMobile
          ? '点击「开始游戏」按钮或点击屏幕重开 · 点击屏幕两侧左右转'
          : '点击「开始游戏」按钮或按 Space 快速重开。',
        summary: `本局 ${model.gameState.score} 分 · 长度 ${model.gameState.snake.length} · ${highScoreLabel}`,
      };
    default:
      return {
        kicker: '',
        title: '',
        message: '',
        messageMobile: '',
        summary: '',
      };
  }
}
