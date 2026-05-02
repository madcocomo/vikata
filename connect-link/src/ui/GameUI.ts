import { GameEngine } from '../core/GameEngine';
import { CanvasRenderer } from '../renderer/CanvasRenderer';
import { GameEvents } from '../utils/Events';

export class GameUI {
  private canvas: HTMLCanvasElement;
  private canvasRenderer: CanvasRenderer;
  private gameEngine: GameEngine;
  private levelDisplay: HTMLElement;
  private movesDisplay: HTMLElement;
  private resetBtn: HTMLElement;
  private nextBtn: HTMLElement;
  private prevBtn: HTMLElement;
  private hintBtn: HTMLElement;
  private winOverlay: HTMLElement;
  private nextLevelBtn: HTMLElement;

  constructor() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.levelDisplay = document.getElementById('level-display')!;
    this.movesDisplay = document.getElementById('moves-display')!;
    this.resetBtn = document.getElementById('reset-btn')!;
    this.nextBtn = document.getElementById('next-btn')!;
    this.prevBtn = document.getElementById('prev-btn')!;
    this.hintBtn = document.getElementById('hint-btn')!;
    this.winOverlay = document.getElementById('win-overlay')!;
    this.nextLevelBtn = document.getElementById('next-level-btn')!;

    this.canvasRenderer = new CanvasRenderer(this.canvas);
    this.gameEngine = new GameEngine();

    this.initialize();
  }

  private initialize(): void {
    this.setupEventListeners();
    this.gameEngine.loadProgress();
    this.gameEngine.initializeLevel(1);
    this.render();
  }

  private setupEventListeners(): void {
    this.canvas.addEventListener('click', (e) => this.handleCanvasClick(e));
    this.canvas.addEventListener('mousemove', (e) => this.handleCanvasMouseMove(e));
    this.canvas.addEventListener('mouseleave', () => this.handleCanvasMouseLeave());

    this.resetBtn.addEventListener('click', () => this.handleReset());
    this.nextBtn.addEventListener('click', () => this.handleNext());
    this.prevBtn.addEventListener('click', () => this.handlePrev());
    this.hintBtn.addEventListener('click', () => this.handleHint());
    this.nextLevelBtn.addEventListener('click', () => this.handleNextLevel());

    this.gameEngine.on(GameEvents.LEVEL_CHANGED, () => {
      this.updateUI();
      this.render();
    });

    this.gameEngine.on(GameEvents.TILE_CLICKED, () => {
      this.updateUI();
      this.render();
    });

    this.gameEngine.on(GameEvents.GAME_RESET, () => {
      this.hideWinOverlay();
      this.updateUI();
      this.render();
    });

    this.gameEngine.on(GameEvents.LEVEL_COMPLETED, () => {
      this.showWinOverlay();
    });
  }

  private handleCanvasClick(e: MouseEvent): void {
    const tilePos = this.canvasRenderer.getTileAtPosition(e.clientX, e.clientY);
    if (tilePos) {
      this.gameEngine.handleTileClick(tilePos.row, tilePos.col);
    }
  }

  private handleCanvasMouseMove(e: MouseEvent): void {
    const tilePos = this.canvasRenderer.getTileAtPosition(e.clientX, e.clientY);
    if (tilePos) {
      this.canvasRenderer.setHoveredTile(tilePos.row, tilePos.col);
    } else {
      this.canvasRenderer.setHoveredTile(null, null);
    }
    this.render();
  }

  private handleCanvasMouseLeave(): void {
    this.canvasRenderer.setHoveredTile(null, null);
    this.render();
  }

  private handleReset(): void {
    this.gameEngine.resetLevel();
  }

  private handleNext(): void {
    this.gameEngine.nextLevel();
  }

  private handlePrev(): void {
    this.gameEngine.previousLevel();
  }

  private handleHint(): void {
    this.render(true);
    setTimeout(() => this.render(false), 2000);
  }

  private handleNextLevel(): void {
    this.hideWinOverlay();
    this.gameEngine.nextLevel();
  }

  private updateUI(): void {
    const gameState = this.gameEngine.getGameState();
    this.levelDisplay.textContent = `Level: ${gameState.currentLevel}`;
    this.movesDisplay.textContent = `Moves: ${gameState.totalMoves}`;
  }

  private render(showPath: boolean = false): void {
    const grid = this.gameEngine.getCurrentGrid();
    if (grid) {
      this.canvasRenderer.render(grid, showPath);
    }
  }

  private showWinOverlay(): void {
    this.winOverlay.classList.remove('hidden');
  }

  private hideWinOverlay(): void {
    this.winOverlay.classList.add('hidden');
  }
}
