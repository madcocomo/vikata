import { Tile } from '../core/Tile';
import { TileType } from '../core/types';
import { COLORS } from '../utils/Constants';

export class TileRenderer {
  private ctx: CanvasRenderingContext2D;
  private tileSize: number;
  private padding: number;

  constructor(ctx: CanvasRenderingContext2D, tileSize: number, padding: number) {
    this.ctx = ctx;
    this.tileSize = tileSize;
    this.padding = padding;
  }

  render(tile: Tile, x: number, y: number, isHovered: boolean = false): void {
    this.drawTileBackground(x, y, isHovered);

    if (tile.type === TileType.EMPTY) {
      this.drawTileBorder(x, y);
      return;
    }

    this.drawTileContent(tile, x, y);
    this.drawTileBorder(x, y);
  }

  private drawTileBackground(x: number, y: number, isHovered: boolean): void {
    this.ctx.fillStyle = isHovered ? COLORS.HOVER_COLOR : COLORS.TILE_BACKGROUND;
    this.ctx.fillRect(x, y, this.tileSize, this.tileSize);
  }

  private drawTileBorder(x: number, y: number): void {
    this.ctx.strokeStyle = COLORS.TILE_BORDER;
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(x + 1, y + 1, this.tileSize - 2, this.tileSize - 2);
  }

  private drawTileContent(tile: Tile, x: number, y: number): void {
    const centerX = x + this.tileSize / 2;
    const centerY = y + this.tileSize / 2;
    const pipeWidth = Math.floor(this.tileSize * 0.3);
    const pipeLength = this.tileSize / 2 - this.padding;

    this.ctx.save();
    this.ctx.translate(centerX, centerY);
    this.ctx.rotate((tile.rotation * Math.PI) / 180);

    this.ctx.fillStyle = tile.color;

    switch (tile.type) {
      case TileType.STRAIGHT:
        this.drawStraightPipe(pipeWidth, pipeLength);
        break;

      case TileType.CORNER:
        this.drawCornerPipe(pipeWidth, pipeLength);
        break;

      case TileType.NUMBERED_ENDPOINT:
        this.drawEndpointPipe(tile, pipeWidth, pipeLength);
        break;
    }

    this.ctx.restore();
  }

  private drawStraightPipe(pipeWidth: number, pipeLength: number): void {
    this.ctx.fillRect(-pipeWidth / 2, -pipeLength, pipeWidth, pipeLength * 2);
  }

  private drawCornerPipe(pipeWidth: number, pipeLength: number): void {
    this.ctx.beginPath();

    this.ctx.moveTo(0, -pipeLength);
    this.ctx.lineTo(0, -pipeWidth / 2);
    this.ctx.arc(0, 0, pipeWidth / 2, -Math.PI / 2, 0, false);
    this.ctx.lineTo(pipeLength, 0);
    this.ctx.lineTo(pipeWidth / 2, 0);
    this.ctx.arc(0, 0, pipeWidth / 2, 0, Math.PI / 2, false);
    this.ctx.lineTo(0, pipeLength);
    this.ctx.lineTo(0, pipeWidth / 2);
    this.ctx.arc(0, 0, pipeWidth / 2, Math.PI / 2, Math.PI, false);
    this.ctx.lineTo(-pipeLength, 0);
    this.ctx.lineTo(-pipeWidth / 2, 0);
    this.ctx.arc(0, 0, pipeWidth / 2, Math.PI, -Math.PI / 2, false);
    this.ctx.closePath();

    this.ctx.fill();
  }

  private drawEndpointPipe(tile: Tile, pipeWidth: number, pipeLength: number): void {
    const connections = tile.getConnections();

    if (connections.length > 0) {
      const dir = connections[0].direction;
      const angle = (dir * Math.PI) / 2;

      this.ctx.save();
      this.ctx.rotate(angle);

      this.ctx.fillRect(-pipeWidth / 2, -pipeLength * 0.8, pipeWidth, pipeLength * 0.8);

      this.ctx.restore();

      this.ctx.save();
      this.ctx.fillStyle = tile.color;
      this.ctx.beginPath();
      this.ctx.arc(0, 0, pipeWidth * 0.7, 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.fillStyle = 'white';
      this.ctx.font = `bold ${Math.floor(this.tileSize * 0.35)}px Arial`;
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      if (tile.endpointId !== null) {
        this.ctx.fillText(tile.endpointId.toString(), 0, 0);
      }

      this.ctx.restore();
    }
  }

  renderHighlightPath(path: { row: number; col: number }[], tileSize: number, padding: number, color: string): void {
    this.ctx.save();
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 4;
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';

    const pathPoints: { x: number; y: number }[] = [];

    for (const pos of path) {
      const centerX = pos.col * tileSize + tileSize / 2 + padding;
      const centerY = pos.row * tileSize + tileSize / 2 + padding;
      pathPoints.push({ x: centerX, y: centerY });
    }

    if (pathPoints.length > 1) {
      this.ctx.beginPath();
      this.ctx.moveTo(pathPoints[0].x, pathPoints[0].y);

      for (let i = 1; i < pathPoints.length; i++) {
        const prev = pathPoints[i - 1];
        const curr = pathPoints[i];

        const midX = (prev.x + curr.x) / 2;
        const midY = (prev.y + curr.y) / 2;

        this.ctx.quadraticCurveTo(prev.x, prev.y, midX, midY);
      }

      this.ctx.stroke();
    }

    this.ctx.restore();
  }
}
