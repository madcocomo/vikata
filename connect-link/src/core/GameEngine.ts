import { Grid } from './Grid';
import { Level } from './Level';
import { Tile } from './Tile';
import { EventEmitter, GameEvents } from '../utils/Events';
import { GameState } from './types';

export class GameEngine extends EventEmitter {
  private grid: Grid | null = null;
  private currentLevel: number = 1;
  private totalMoves: number = 0;
  private gameState: GameState;
  private level: Level;
  private initialGridState: any = null;

  constructor() {
    super();
    this.level = new Level();
    this.gameState = {
      currentLevel: 1,
      totalMoves: 0,
      isCompleted: false
    };
  }

  initializeLevel(levelId: number): void {
    const levelData = this.level.getLevel(levelId);
    if (!levelData) {
      console.error(`Level ${levelId} not found`);
      return;
    }

    this.grid = new Grid(levelData.size);
    const gridData = this.level.createGridFromLevel(levelData);

    for (let row = 0; row < levelData.size; row++) {
      for (let col = 0; col < levelData.size; col++) {
        this.grid.setTile(row, col, gridData[row][col]);
      }
    }

    this.initialGridState = this.serializeGrid();
    this.currentLevel = levelId;
    this.totalMoves = 0;
    this.updateGameState();

    this.emit(GameEvents.LEVEL_CHANGED, { levelId, grid: this.grid });
  }

  handleTileClick(row: number, col: number): void {
    if (!this.grid || this.gameState.isCompleted) {
      return;
    }

    const tile = this.grid.getTile(row, col);
    if (tile && !tile.isFixed) {
      this.grid.rotateTile(row, col);
      this.totalMoves++;
      this.updateGameState();
      this.emit(GameEvents.TILE_CLICKED, { row, col, tile });

      if (this.checkCompletion()) {
        this.onLevelCompleted();
      }
    }
  }

  private checkCompletion(): boolean {
    if (!this.grid) return false;
    const isComplete = this.grid.isCompleted();
    this.gameState.isCompleted = isComplete;
    return isComplete;
  }

  private onLevelCompleted(): void {
    this.gameState.isCompleted = true;
    this.gameState.endTime = Date.now();
    this.emit(GameEvents.LEVEL_COMPLETED, {
      levelId: this.currentLevel,
      moves: this.totalMoves,
      time: this.getElapsedTime()
    });

    this.saveProgress();
  }

  resetLevel(): void {
    if (!this.grid || !this.initialGridState) {
      return;
    }

    this.deserializeGrid(this.initialGridState);
    this.totalMoves = 0;
    this.gameState.isCompleted = false;
    this.gameState.endTime = undefined;
    this.updateGameState();

    this.emit(GameEvents.GAME_RESET, { levelId: this.currentLevel });
  }

  nextLevel(): void {
    const nextLevelId = this.currentLevel + 1;
    if (this.level.getLevel(nextLevelId)) {
      this.initializeLevel(nextLevelId);
    }
  }

  previousLevel(): void {
    const prevLevelId = this.currentLevel - 1;
    if (this.level.getLevel(prevLevelId)) {
      this.initializeLevel(prevLevelId);
    }
  }

  getCurrentGrid(): Grid | null {
    return this.grid;
  }

  getCurrentLevel(): number {
    return this.currentLevel;
  }

  getTotalMoves(): number {
    return this.totalMoves;
  }

  getGameState(): GameState {
    return { ...this.gameState };
  }

  getElapsedTime(): number {
    if (this.gameState.startTime && this.gameState.endTime) {
      return this.gameState.endTime - this.gameState.startTime;
    }
    return 0;
  }

  private updateGameState(): void {
    this.gameState.currentLevel = this.currentLevel;
    this.gameState.totalMoves = this.totalMoves;
  }

  private serializeGrid(): any {
    if (!this.grid) return null;

    const serialized: any = {
      size: this.grid.size,
      tiles: []
    };

    for (let row = 0; row < this.grid.size; row++) {
      serialized.tiles[row] = [];
      for (let col = 0; col < this.grid.size; col++) {
        const tile = this.grid.getTile(row, col);
        serialized.tiles[row][col] = tile ? tile.toJSON() : null;
      }
    }

    return serialized;
  }

  private deserializeGrid(data: any): void {
    if (!this.grid) return;

    for (let row = 0; row < this.grid.size; row++) {
      for (let col = 0; col < this.grid.size; col++) {
        const tileData = data.tiles[row][col];
        if (tileData) {
          const tile = Tile.fromJSON(tileData, row, col);
          this.grid.setTile(row, col, tile);
        }
      }
    }
  }

  private saveProgress(): void {
    const progress = {
      currentLevel: this.currentLevel,
      completedLevels: this.getCompletedLevels()
    };
    localStorage.setItem('connect-link-progress', JSON.stringify(progress));
  }

  private getCompletedLevels(): number[] {
    const progress = localStorage.getItem('connect-link-progress');
    if (progress) {
      const data = JSON.parse(progress);
      return data.completedLevels || [];
    }
    return [];
  }

  loadProgress(): void {
    const progress = localStorage.getItem('connect-link-progress');
    if (progress) {
      const data = JSON.parse(progress);
      if (data.currentLevel) {
        this.currentLevel = data.currentLevel;
      }
    }
  }
}
