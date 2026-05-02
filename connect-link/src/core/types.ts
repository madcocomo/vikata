export enum Direction {
  UP = 0,
  RIGHT = 1,
  DOWN = 2,
  LEFT = 3
}

export enum TileType {
  EMPTY = 'empty',
  STRAIGHT = 'straight',
  CORNER = 'corner',
  NUMBERED_ENDPOINT = 'numbered_endpoint'
}

export interface Connection {
  direction: Direction;
  connected: boolean;
}

export interface Position {
  row: number;
  col: number;
}

export interface Path {
  positions: Position[];
  endpointId: number;
  isValid: boolean;
}

export interface LevelData {
  id: number;
  name: string;
  size: number;
  grid: TileData[][];
  hints?: string;
}

export interface TileData {
  type: TileType;
  rotation: number;
  endpointId?: number;
  color?: string;
  isFixed?: boolean;
}

export interface GameState {
  currentLevel: number;
  totalMoves: number;
  isCompleted: boolean;
  startTime?: number;
  endTime?: number;
}
