import { Tile } from './Tile';
import { Direction, Position, Path, TileType } from './types';

export class Grid {
  size: number;
  tiles: Tile[][];
  endpoints: Map<number, Position[]>;

  constructor(size: number) {
    this.size = size;
    this.tiles = [];
    this.endpoints = new Map();
    this.initializeGrid();
  }

  private initializeGrid(): void {
    this.tiles = [];
    for (let row = 0; row < this.size; row++) {
      this.tiles[row] = [];
      for (let col = 0; col < this.size; col++) {
        this.tiles[row][col] = new Tile(TileType.EMPTY, 0, null, '', false, row, col);
      }
    }
  }

  getTile(row: number, col: number): Tile | null {
    if (this.isValidPosition(row, col)) {
      return this.tiles[row][col];
    }
    return null;
  }

  setTile(row: number, col: number, tile: Tile): void {
    if (this.isValidPosition(row, col)) {
      tile.row = row;
      tile.col = col;
      this.tiles[row][col] = tile;

      if (tile.type === TileType.NUMBERED_ENDPOINT && tile.endpointId !== null) {
        if (!this.endpoints.has(tile.endpointId)) {
          this.endpoints.set(tile.endpointId, []);
        }
        this.endpoints.get(tile.endpointId)!.push({ row, col });
      }
    }
  }

  rotateTile(row: number, col: number): void {
    const tile = this.getTile(row, col);
    if (tile && !tile.isFixed) {
      tile.rotate();
    }
  }

  isValidPosition(row: number, col: number): boolean {
    return row >= 0 && row < this.size && col >= 0 && col < this.size;
  }

  getOppositeDirection(direction: Direction): Direction {
    return (direction + 2) % 4;
  }

  canConnect(tile1: Tile, tile2: Tile, direction: Direction): boolean {
    const conn1 = tile1.getConnections();
    const conn2 = tile2.getConnections();

    const connection1 = conn1.find(c => c.direction === direction);
    const connection2 = conn2.find(c => c.direction === this.getOppositeDirection(direction));

    return !!(connection1 && connection2);
  }

  findAllPaths(): Path[] {
    const paths: Path[] = [];
    const visitedEndpoints = new Set<number>();

    for (const [endpointId, positions] of this.endpoints.entries()) {
      if (visitedEndpoints.has(endpointId)) {
        continue;
      }

      if (positions.length !== 2) {
        paths.push({
          positions: positions,
          endpointId,
          isValid: false
        });
        continue;
      }

      const [startPos, endPos] = positions;
      const visited: boolean[][] = Array(this.size).fill(null).map(() => Array(this.size).fill(false));
      const path: Position[] = [];

      const found = this.dfs(startPos.row, startPos.col, visited, path, endpointId, endPos);

      paths.push({
        positions: found ? path : [startPos],
        endpointId,
        isValid: found
      });

      if (found) {
        visitedEndpoints.add(endpointId);
      }
    }

    return paths;
  }

  private dfs(
    row: number,
    col: number,
    visited: boolean[][],
    path: Position[],
    endpointId: number,
    targetPos: Position
  ): boolean {
    if (row === targetPos.row && col === targetPos.col) {
      path.push({ row, col });
      return true;
    }

    if (!this.isValidPosition(row, col) || visited[row][col]) {
      return false;
    }

    const tile = this.getTile(row, col);
    if (!tile || tile.type === TileType.EMPTY) {
      return false;
    }

    visited[row][col] = true;
    path.push({ row, col });

    const connections = tile.getConnections();
    for (const connection of connections) {
      const nextRow = row + this.getDirectionDelta(connection.direction).dr;
      const nextCol = col + this.getDirectionDelta(connection.direction).dc;

      if (this.isValidPosition(nextRow, nextCol)) {
        const nextTile = this.getTile(nextRow, nextCol);
        if (nextTile && this.canConnect(tile, nextTile, connection.direction)) {
          if (this.dfs(nextRow, nextCol, visited, path, endpointId, targetPos)) {
            return true;
          }
        }
      }
    }

    path.pop();
    return false;
  }

  private getDirectionDelta(direction: Direction): { dr: number; dc: number } {
    switch (direction) {
      case Direction.UP:
        return { dr: -1, dc: 0 };
      case Direction.RIGHT:
        return { dr: 0, dc: 1 };
      case Direction.DOWN:
        return { dr: 1, dc: 0 };
      case Direction.LEFT:
        return { dr: 0, dc: -1 };
    }
  }

  isCompleted(): boolean {
    const paths = this.findAllPaths();

    if (paths.length === 0) {
      return false;
    }

    for (const path of paths) {
      if (!path.isValid) {
        return false;
      }
    }

    return true;
  }

  getCompletedPaths(): Path[] {
    return this.findAllPaths().filter(p => p.isValid);
  }

  reset(): void {
    for (let row = 0; row < this.size; row++) {
      for (let col = 0; col < this.size; col++) {
        const tile = this.getTile(row, col);
        if (tile && !tile.isFixed) {
          tile.rotation = 0;
        }
      }
    }
  }

  clone(): Grid {
    const newGrid = new Grid(this.size);
    for (let row = 0; row < this.size; row++) {
      for (let col = 0; col < this.size; col++) {
        const tile = this.getTile(row, col);
        if (tile) {
          newGrid.setTile(row, col, tile.clone());
        }
      }
    }
    return newGrid;
  }
}
