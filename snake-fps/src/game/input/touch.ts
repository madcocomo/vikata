import type { RelativeTurn } from '../core/types';

export interface TouchBindings {
  onTurn: (turn: RelativeTurn) => void;
  onPrimaryAction?: () => void;
  onPauseToggle?: () => void;
  target?: Element | Window;
  swipeThreshold?: number;
  tapTopZoneHeight?: number;
  /** 移动端不启用滑屏转向，只启用点击屏幕两侧转向。默认 false。*/
  noSwipe?: boolean;
}

export class TouchController {
  private readonly target: EventTarget;
  private readonly swipeThreshold: number;
  private readonly tapTopZoneHeight: number;
  private readonly noSwipe: boolean;

  constructor(private readonly bindings: TouchBindings) {
    this.target = bindings.target ?? window;
    this.swipeThreshold = bindings.swipeThreshold ?? 40;
    this.tapTopZoneHeight = bindings.tapTopZoneHeight ?? 0.12;
    this.noSwipe = bindings.noSwipe ?? false;
    this.target.addEventListener('touchstart', this.handleTouchStart as EventListener, { passive: false });
    this.target.addEventListener('touchend', this.handleTouchEnd as EventListener);
  }

  dispose(): void {
    this.target.removeEventListener('touchstart', this.handleTouchStart as EventListener);
    this.target.removeEventListener('touchend', this.handleTouchEnd as EventListener);
  }

  private readonly handleTouchStart = (event: TouchEvent): void => {
    const touch = event.touches[0];
    if (!touch) return;

    // 触摸在按钮上时不拦截，让按钮正常响应
    if (this.isInteractiveElement(event.target as HTMLElement)) {
      return;
    }

    event.preventDefault();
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

  private isInteractiveElement(el: HTMLElement): boolean {
    if (!el) return false;
    if (el.tagName === 'BUTTON') return true;
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return true;
    const role = el.getAttribute('role');
    if (role === 'button' || role === 'link') return true;
    if (el.getAttribute('data-role') === 'primary-action') return true;
    if (el.getAttribute('data-role') === 'overlay-primary-action') return true;
    return false;
  }

  private readonly handleTouchEnd = (event: TouchEvent): void => {
    const endTouch = event.changedTouches[0];
    if (!endTouch) return;

    // 不启用滑动时，只保留 handleTouchStart 中的点击转向
    if (this.noSwipe) {
      return;
    }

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
