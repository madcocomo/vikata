import { beforeEach, describe, expect, test, vi } from 'vitest';
import { TouchControls, type TouchControlsBindings } from '../../src/ui/touch-controls';

function createMockDocument() {
  const elements: { tag: string; role: string; eventTypes: string[] }[] = [];

  const createElement = vi.fn((tag: string) => {
    const idx = elements.length;
    elements.push({ tag, role: '', eventTypes: [] });

    const setAttribute = vi.fn((attr: string, val: string) => {
      if (attr === 'data-role') {
        elements[idx].role = val;
      }
    });

    const addEventListener = vi.fn((type: string) => {
      elements[idx].eventTypes.push(type);
    });

    const dataset = { role: '' };
    Object.defineProperty(dataset, 'role', {
      set: (val: string) => { elements[idx].role = val; },
      get: () => elements[idx].role,
      configurable: true,
    });

    const el = {
      dataset,
      classList: { add: vi.fn(), remove: vi.fn(), toggle: vi.fn() },
      textContent: '',
      addEventListener,
      removeEventListener: vi.fn(),
      setAttribute,
      getAttribute: vi.fn(),
      appendChild: vi.fn(),
      remove: vi.fn(),
    } as unknown as HTMLElement;

    return el;
  });

  const querySelector = vi.fn();

  const doc = { createElement, querySelector } as unknown as Document;
  return { doc, elements };
}

describe('TouchControls', () => {
  let mockDoc: ReturnType<typeof createMockDocument>;
  let controls: TouchControls;

  beforeEach(() => {
    mockDoc = createMockDocument();
    const bindings: TouchControlsBindings = {
      onPrimaryAction: vi.fn(),
      onPauseToggle: vi.fn(),
    };
    controls = new TouchControls(mockDoc.doc, bindings);
  });

  function getByTag(tag: string) {
    return mockDoc.elements.find(e => e.tag === tag);
  }

  test('creates container div with touch-controls role', () => {
    const container = getByTag('div');
    expect(container).toBeDefined();
    expect(container?.role).toBe('touch-controls');
  });

  test('creates primary action button with correct role', () => {
    const btn = getByTag('button');
    expect(btn).toBeDefined();
    expect(btn!.role).toBe('primary-action');
  });

  test('creates pause toggle button with correct role', () => {
    const buttons = mockDoc.elements.filter(e => e.tag === 'button');
    expect(buttons).toHaveLength(2);
    const roles = buttons.map(b => b.role).sort();
    expect(roles).toEqual(['pause-toggle', 'primary-action']);
  });

  test('registers click and touchstart listeners on buttons', () => {
    const buttons = mockDoc.elements.filter(e => e.tag === 'button');
    for (const btn of buttons) {
      expect(btn.eventTypes).toContain('click');
      expect(btn.eventTypes).toContain('touchstart');
    }
  });
});
