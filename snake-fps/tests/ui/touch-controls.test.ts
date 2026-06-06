import { beforeEach, describe, expect, test, vi } from 'vitest';
import { TouchControls, type TouchControlsBindings } from '../../src/ui/touch-controls';

function createMockDocument() {
  const elements = new Map<string, { role: string; listeners: [string, Function][]; element: HTMLElement }>();

  const createElement = vi.fn();
  const querySelector = vi.fn((selector: string): HTMLElement | null => {
    let key: string | undefined;
    if (selector.includes('.touch-controls')) {
      key = 'touch-controls';
    } else {
      const roleMatch = selector.match(/\[data-role="([^"]+)"\]/);
      key = roleMatch?.[1];
    }
    if (!key) return null;

    if (!elements.has(key)) {
      const listeners: [string, Function][] = [];
      const el = {
        addEventListener: vi.fn((type: string, handler: Function) => {
          listeners.push([type, handler]);
        }),
        removeEventListener: vi.fn(),
      } as unknown as HTMLElement;
      elements.set(key, { role: key, listeners, element: el });
    }
    return elements.get(key)!.element;
  });

  const doc = { createElement, querySelector } as unknown as Document;

  return {
    doc,
    elements,
    getListenerCalls: (role: string) => elements.get(role)?.listeners ?? [],
  };
}

describe('TouchControls', () => {
  let mock: ReturnType<typeof createMockDocument>;
  let controls: TouchControls;

  beforeEach(() => {
    mock = createMockDocument();
    const bindings: TouchControlsBindings = {
      onPrimaryAction: vi.fn(),
      onPauseToggle: vi.fn(),
    };
    controls = new TouchControls(mock.doc, bindings);
  });

  test('finds container by .touch-controls', () => {
    expect(mock.elements.has('touch-controls')).toBe(true);
  });

  test('finds primary-action button', () => {
    expect(mock.elements.has('primary-action')).toBe(true);
  });

  test('finds pause-toggle button', () => {
    expect(mock.elements.has('pause-toggle')).toBe(true);
  });

  test('registers click listener on primary button', () => {
    const calls = mock.getListenerCalls('primary-action');
    const hasClick = calls.some(([type]) => type === 'click');
    expect(hasClick).toBe(true);
  });

  test('registers touchstart listener on primary button', () => {
    const calls = mock.getListenerCalls('primary-action');
    const hasTouchStart = calls.some(([type]) => type === 'touchstart');
    expect(hasTouchStart).toBe(true);
  });

  test('registers click listener on pause button', () => {
    const calls = mock.getListenerCalls('pause-toggle');
    const hasClick = calls.some(([type]) => type === 'click');
    expect(hasClick).toBe(true);
  });

  test('registers touchstart listener on pause button', () => {
    const calls = mock.getListenerCalls('pause-toggle');
    const hasTouchStart = calls.some(([type]) => type === 'touchstart');
    expect(hasTouchStart).toBe(true);
  });
});
