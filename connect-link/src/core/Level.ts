import { LevelData } from './types';
import { Tile } from './Tile';
import levelsData from '../level/levels.json';

export class Level {
  private levels: LevelData[] = [];

  constructor() {
    this.loadLevels();
  }

  private loadLevels(): void {
    this.levels = levelsData as LevelData[];
  }

  getLevel(id: number): LevelData | null {
    return this.levels.find(level => level.id === id) || null;
  }

  getTotalLevels(): number {
    return this.levels.length;
  }

  createGridFromLevel(levelData: LevelData): Tile[][] {
    const grid: Tile[][] = [];

    for (let row = 0; row < levelData.size; row++) {
      grid[row] = [];
      for (let col = 0; col < levelData.size; col++) {
        const tileData = levelData.grid[row][col];
        grid[row][col] = Tile.fromJSON(tileData, row, col);
      }
    }

    return grid;
  }

  getAllLevels(): LevelData[] {
    return [...this.levels];
  }
}
