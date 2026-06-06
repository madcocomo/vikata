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
    this.container = this.createContainer();
    this.primaryButton = this.createButton('primary-action', '▶', bindings.onPrimaryAction);
    this.pauseButton = this.createButton('pause-toggle', '⏸', bindings.onPauseToggle);
    this.container.appendChild(this.primaryButton);
    this.container.appendChild(this.pauseButton);
  }

  private createContainer(): HTMLElement {
    const container = this.doc.createElement('div');
    container.dataset.role = 'touch-controls';
    container.setAttribute('aria-label', '触屏控制按钮');
    container.classList.add('touch-controls');
    return container;
  }

  private createButton(
    role: string,
    label: string,
    onClick?: () => void,
  ): HTMLElement {
    const button = this.doc.createElement('button');
    button.dataset.role = role;
    button.textContent = label;
    button.setAttribute('aria-label', label === '▶' ? '开始' : '暂停');
    button.classList.add('touch-controls__btn');

    const handler = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
      onClick?.();
    };

    button.addEventListener('click', handler);
    button.addEventListener('touchstart', handler);

    return button;
  }

  dispose(): void {
    this.container.remove();
  }
}
