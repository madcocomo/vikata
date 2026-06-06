import type { RelativeTurn } from '../core/types';

export interface TouchBindings {
  onTurn: (turn: RelativeTurn) => void;
  onPrimaryAction?: () => void;
  onPauseToggle?: () => void;
  target?: Element | Window;
  swipeThreshold?: number;
  tapTopZoneHeight?: number;
}

export class TouchController {
  private readonly target: EventTarget;
  private readonly swipeThreshold: number;
  private readonly tapTopZoneHeight: number;

  constructor(private readonly bindings: TouchBindings) {
    this.target = bindings.target ?? window;
    this.swipeThreshold = bindings.swipeThreshold ?? 40;
    this.tapTopZoneHeight = bindings.tapTopZoneHeight ?? 0.12;
    this.target.addEventListener('touchstart', this.handleTouchStart as EventListener, { passive: false });
    this.target.addEventListener('touchend', this.handleTouchEnd as EventListener);
  }

  dispose(): void {
    this.target.removeEventListener('touchstart', this.handleTouchStart as EventListener);
    this.target.removeEventListener('touchend', this.handleTouchEnd as EventListener);
  }

  private readonly handleTouchStart = (event: TouchEvent): void => {
    event.preventDefault();
    const touch = event.touches[0];
    if (!touch) return;
    this.startX = touch.clientX;
    this.startY = touch.clientY;

    const target = this.target as Window;
    const viewportHeight = 'innerHeight' in target ? target.innerHeight : (event.target as HTMLElement)?.clientHeight ?? 600;
    const viewportWidth = 'innerWidth' in target ? target.innerWidth : (event.target as HTMLElement)?.clientWidth ?? 800;
    const topZoneY = viewportHeight * this.tapTopZoneHeight;

    if (touch.clientY < topZoneY) {
      return;
    }

    const halfWidth = viewportWidth / 2;
    const tapThreshold = halfWidth * this.tapTopZoneHeight;
    if (Math.abs(touch.clientX - halfWidth) <= tapThreshold) {
      return;
    }

    this.bindings.onTurn(touch.clientX < halfWidth ? 'left' : 'right');
  };

  private readonly handleTouchEnd = (event: TouchEvent): void => {
    const endTouch = event.changedTouches[0];
    if (!endTouch) return;

    const target = this.target as Window;
    const viewportHeight = 'innerHeight' in target ? target.innerHeight : (event.target as HTMLElement)?.clientHeight ?? 600;
    const startY = this.startY ?? endTouch.clientY;

    if (startY < viewportHeight * this.tapTopZoneHeight) {
      return;
    }

    const dx = endTouch.clientX - (this.startX ?? endTouch.clientX);

    if (Math.abs(dx) >= this.swipeThreshold) {
      this.bindings.onTurn(dx > 0 ? 'right' : 'left');
    }
  };

  private startX: number | undefined;
  private startY: number | undefined;
}
