import { TileType, Direction, Connection } from './types';
import { ENDPOINT_COLORS } from '../utils/Constants';

export class Tile {
  type: TileType;
  rotation: number;
  endpointId: number | null;
  color: string;
  isFixed: boolean;
  row: number;
  col: number;

  constructor(
    type: TileType = TileType.EMPTY,
    rotation: number = 0,
    endpointId: number | null = null,
    color: string = ENDPOINT_COLORS[0],
    isFixed: boolean = false,
    row: number = 0,
    col: number = 0
  ) {
    this.type = type;
    this.rotation = rotation;
    this.endpointId = endpointId;
    this.color = color;
    this.isFixed = isFixed;
    this.row = row;
    this.col = col;
  }

  rotate(): void {
    if (!this.isFixed) {
      this.rotation = (this.rotation + 90) % 360;
    }
  }

  getConnections(): Connection[] {
    const connections: Connection[] = [];

    switch (this.type) {
      case TileType.EMPTY:
        break;

      case TileType.STRAIGHT:
        if (this.rotation % 180 === 0) {
          connections.push(
            { direction: Direction.LEFT, connected: false },
            { direction: Direction.RIGHT, connected: false }
          );
        } else {
          connections.push(
            { direction: Direction.UP, connected: false },
            { direction: Direction.DOWN, connected: false }
          );
        }
        break;

      case TileType.CORNER:
        switch (this.rotation) {
          case 0:
            connections.push(
              { direction: Direction.UP, connected: false },
              { direction: Direction.RIGHT, connected: false }
            );
            break;
          case 90:
            connections.push(
              { direction: Direction.RIGHT, connected: false },
              { direction: Direction.DOWN, connected: false }
            );
            break;
          case 180:
            connections.push(
              { direction: Direction.DOWN, connected: false },
              { direction: Direction.LEFT, connected: false }
            );
            break;
          case 270:
            connections.push(
              { direction: Direction.LEFT, connected: false },
              { direction: Direction.UP, connected: false }
            );
            break;
        }
        break;

      case TileType.NUMBERED_ENDPOINT:
        switch (this.rotation) {
          case 0:
            connections.push({ direction: Direction.UP, connected: false });
            break;
          case 90:
            connections.push({ direction: Direction.RIGHT, connected: false });
            break;
          case 180:
            connections.push({ direction: Direction.DOWN, connected: false });
            break;
          case 270:
            connections.push({ direction: Direction.LEFT, connected: false });
            break;
        }
        break;
    }

    return connections;
  }

  clone(): Tile {
    return new Tile(
      this.type,
      this.rotation,
      this.endpointId,
      this.color,
      this.isFixed,
      this.row,
      this.col
    );
  }

  toJSON(): any {
    return {
      type: this.type,
      rotation: this.rotation,
      endpointId: this.endpointId,
      color: this.color,
      isFixed: this.isFixed
    };
  }

  static fromJSON(data: any, row: number, col: number): Tile {
    const endpointId = data.endpointId !== undefined ? data.endpointId : null;
    const colorIndex = endpointId ? endpointId - 1 : 0;
    const color = data.color || ENDPOINT_COLORS[colorIndex] || ENDPOINT_COLORS[0];

    return new Tile(
      data.type,
      data.rotation || 0,
      endpointId,
      color,
      data.isFixed || false,
      row,
      col
    );
  }
}
