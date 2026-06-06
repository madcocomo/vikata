export interface TouchControlsBindings {
  onPrimaryAction?: () => void;
  onPauseToggle?: () => void;
}

export class TouchControls {
  private readonly container: HTMLElement;
  private readonly primaryButton: HTMLElement;
  private readonly pauseButton: HTMLElement;

  constructor(
    private readonly doc: Document = document,
    private readonly bindings: TouchControlsBindings = {},
  ) {
    this.container = this.getRequiredElement('.touch-controls');
    this.primaryButton = this.getRequiredElement('[data-role="primary-action"]');
    this.pauseButton = this.getRequiredElement('[data-role="pause-toggle"]');
    this.bindHandlers();
  }

  private bindHandlers(): void {
    const makeClickHandler = (inner: () => void) => (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
      inner();
    };

    this.primaryButton.addEventListener('click', makeClickHandler(() => {
      this.bindings.onPrimaryAction?.();
    }));
    this.primaryButton.addEventListener('touchstart', () => {
      this.bindings.onPrimaryAction?.();
    });
    this.pauseButton.addEventListener('click', makeClickHandler(() => {
      this.bindings.onPauseToggle?.();
    }));
    this.pauseButton.addEventListener('touchstart', () => {
      this.bindings.onPauseToggle?.();
    });
  }

  private getRequiredElement(selector: string): HTMLElement {
    const element = this.doc.querySelector<HTMLElement>(selector);
    if (!element) {
      throw new Error(`Missing TouchControls element: ${selector}`);
    }
    return element;
  }

  dispose(): void {
    // DOM elements exist in static HTML, just ensure they're visible when needed
  }
}
