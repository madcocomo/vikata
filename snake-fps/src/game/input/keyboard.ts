import type { RelativeTurn } from '../core/types';

export interface KeyboardBindings {
  onTurn: (turn: RelativeTurn) => void;
  onPrimaryAction?: () => void;
  onPauseToggle?: () => void;
  target?: Window;
}

export class KeyboardController {
  private readonly target: Window;

  constructor(private readonly bindings: KeyboardBindings) {
    this.target = bindings.target ?? window;
    this.target.addEventListener('keydown', this.handleKeyDown);
  }

  dispose(): void {
    this.target.removeEventListener('keydown', this.handleKeyDown);
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const lowerKey = event.key.toLowerCase();

    if (lowerKey === 'a' || event.key === 'ArrowLeft') {
      event.preventDefault();
      this.bindings.onTurn('left');
      return;
    }

    if (lowerKey === 'd' || event.key === 'ArrowRight') {
      event.preventDefault();
      this.bindings.onTurn('right');
      return;
    }

    if (event.key === ' ') {
      event.preventDefault();
      this.bindings.onPrimaryAction?.();
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      this.bindings.onPauseToggle?.();
    }
  };
}
