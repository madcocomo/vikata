import { SnakeGame } from '../core/snakeGame';
import type { RelativeTurn, TickResult } from '../core/types';

export type SessionPhase = 'ready' | 'running' | 'paused' | 'game-over';

export interface GameSessionState {
  phase: SessionPhase;
  game: SnakeGame;
}

export class GameSession {
  private game: SnakeGame;
  private phase: SessionPhase = 'ready';

  constructor(private readonly createGame: () => SnakeGame = () => new SnakeGame()) {
    this.game = this.createGame();
  }

  getState(): GameSessionState {
    return {
      phase: this.phase,
      game: this.game,
    };
  }

  start(): void {
    if (this.phase === 'ready') {
      this.phase = 'running';
    }
  }

  restart(): void {
    this.game = this.createGame();
    this.phase = 'running';
  }

  togglePause(): void {
    if (this.phase === 'running') {
      this.phase = 'paused';
      return;
    }

    if (this.phase === 'paused') {
      this.phase = 'running';
    }
  }

  queueTurn(turn: RelativeTurn): void {
    if (this.phase !== 'running') {
      return;
    }

    this.game.queueTurn(turn);
  }

  tick(): TickResult | null {
    if (this.phase !== 'running') {
      return null;
    }

    const result = this.game.advance();

    if (result.status === 'dead') {
      this.phase = 'game-over';
    }

    return result;
  }
}
