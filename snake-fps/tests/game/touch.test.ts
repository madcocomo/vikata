import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { RelativeTurn } from '../../src/game/core/types';
import { TouchController, type TouchBindings } from '../../src/game/input/touch';

type MockTarget = {
  dispatch: (eventType: string, props?: { clientX?: number; clientY?: number }) => void;
  removeEventListener: ReturnType<typeof vi.fn>;
  addEventListener: ReturnType<typeof vi.fn>;
  listeners: Map<string, Set<EventListener>>;
};

function createMock(): { mock: MockTarget; onTurnSpy: ReturnType<typeof vi.fn> & ((turn: RelativeTurn) => void) } {
  const listeners = new Map<string, Set<EventListener>>();
  const innerWidth = 800;
  const innerHeight = 600;
  const onTurnSpy = vi.fn<(turn: RelativeTurn) => void>();

  const addEventListener = vi.fn((event: string, handler: EventListener) => {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event)!.add(handler);
  });

  const removeEventListener = vi.fn((event: string, _handler: EventListener) => {
    listeners.get(event)?.delete(_handler);
  });

  const dispatch = vi.fn((eventType: string, props: { clientX?: number; clientY?: number } = {}) => {
    const handler = listeners.get(eventType)?.values().next().value;
    if (!handler) return;
    const clientX = props.clientX ?? innerWidth / 2;
    const clientY = props.clientY ?? innerHeight / 2;
    const mockEvent = {
      type: eventType,
      clientX,
      clientY,
      touches: [{ clientX, clientY } as Touch],
      changedTouches: [{ clientX, clientY } as unknown as Touch] as unknown as TouchList,
      target: { innerWidth, innerHeight },
      preventDefault: () => {},
    } as unknown as TouchEvent;
    handler(mockEvent);
  });

  return {
    mock: { dispatch, removeEventListener, addEventListener, listeners },
    onTurnSpy,
  };
}

describe('TouchController', () => {
  let controller: TouchController;
  let mock: MockTarget;
  let onTurnSpy: ReturnType<typeof vi.fn> & ((turn: RelativeTurn) => void);

  beforeEach(() => {
    const result = createMock();
    mock = result.mock;
    onTurnSpy = result.onTurnSpy;
    controller = new TouchController({
      onTurn: onTurnSpy,
      target: mock as unknown as Window,
      swipeThreshold: 40,
      tapTopZoneHeight: 0.12,
    });
  });

  afterEach(() => {
    controller.dispose();
  });

  test('dispatches left turn on left swipe', () => {
    mock.dispatch('touchstart', { clientX: 600, clientY: 400 });
    mock.dispatch('touchend', { clientX: 100, clientY: 400 });

    expect(onTurnSpy).toHaveBeenCalledWith('left');
  });

  test('dispatches right turn on right swipe', () => {
    mock.dispatch('touchstart', { clientX: 100, clientY: 400 });
    mock.dispatch('touchend', { clientX: 600, clientY: 400 });

    expect(onTurnSpy).toHaveBeenCalledWith('right');
  });

  test('ignores swipe smaller than threshold', () => {
    mock.dispatch('touchstart', { clientX: 400, clientY: 400 });
    mock.dispatch('touchend', { clientX: 370, clientY: 400 });

    expect(onTurnSpy).not.toHaveBeenCalled();
  });

  test('dispatches left turn on left half tap', () => {
    mock.dispatch('touchstart', { clientX: 100, clientY: 300 });

    expect(onTurnSpy).toHaveBeenCalledWith('left');
  });

  test('dispatches right turn on right half tap', () => {
    mock.dispatch('touchstart', { clientX: 700, clientY: 300 });

    expect(onTurnSpy).toHaveBeenCalledWith('right');
  });

  test('does not dispatch turn when tap is in top zone', () => {
    mock.dispatch('touchstart', { clientX: 400, clientY: 50 });

    expect(onTurnSpy).not.toHaveBeenCalled();
  });

  test('does not dispatch turn when tap is at left edge in top zone', () => {
    mock.dispatch('touchstart', { clientX: 50, clientY: 50 });

    expect(onTurnSpy).not.toHaveBeenCalled();
  });

  test('prevents default on touchstart', () => {
    let defaultPrevented = false;
    const testMock = createMock();
    const handlerRef: { value: EventListener | undefined } = { value: undefined };

    const originalAdd = testMock.mock.addEventListener;
    testMock.mock.addEventListener = vi.fn((event: string, handler: EventListener) => {
      if (event === 'touchstart') {
        handlerRef.value = handler;
      }
      (originalAdd as Function)(event, handler);
    });

    new TouchController({
      onTurn: vi.fn(),
      target: testMock.mock as unknown as Window,
      swipeThreshold: 40,
      tapTopZoneHeight: 0.12,
    }).dispose();

    if (handlerRef.value) {
      const ev = {
        type: 'touchstart',
        clientX: 100,
        clientY: 300,
        touches: [{ clientX: 100, clientY: 300 } as Touch],
        preventDefault: () => { defaultPrevented = true; },
      } as unknown as TouchEvent;
      (handlerRef.value as Function)(ev);
      expect(defaultPrevented).toBe(true);
    }
  });

  test('calls dispose to remove event listeners', () => {
    controller.dispose();

    expect(mock.removeEventListener).toHaveBeenCalledWith('touchstart', expect.any(Function));
    expect(mock.removeEventListener).toHaveBeenCalledWith('touchend', expect.any(Function));
  });
});
