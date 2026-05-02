import { COLORS } from '../utils/Constants';

export class GridRenderer {
  private ctx: CanvasRenderingContext2D;
  private gridSize: number;
  private canvasSize: number;

  constructor(ctx: CanvasRenderingContext2D, gridSize: number, canvasSize: number) {
    this.ctx = ctx;
    this.gridSize = gridSize;
    this.canvasSize = canvasSize;
  }

  renderBackground(): void {
    this.ctx.fillStyle = COLORS.GRID_BACKGROUND;
    this.ctx.fillRect(0, 0, this.canvasSize, this.canvasSize);
  }

  renderGridLines(tileSize: number, padding: number): void {
    this.ctx.strokeStyle = '#cccccc';
    this.ctx.lineWidth = 1;

    const gridWidth = this.gridSize * tileSize;
    const gridHeight = this.gridSize * tileSize;

    for (let i = 0; i <= this.gridSize; i++) {
      const pos = padding + i * tileSize;

      this.ctx.beginPath();
      this.ctx.moveTo(padding, pos);
      this.ctx.lineTo(padding + gridWidth, pos);
      this.ctx.stroke();

      this.ctx.beginPath();
      this.ctx.moveTo(pos, padding);
      this.ctx.lineTo(pos, padding + gridHeight);
      this.ctx.stroke();
    }
  }
}
