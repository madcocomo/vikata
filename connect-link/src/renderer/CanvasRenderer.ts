import { Grid } from '../core/Grid';
import { TileRenderer } from './TileRenderer';
import { GridRenderer as GridRender } from './GridRenderer';
import { TILE_SIZE, GRID_PADDING, CANVAS_SIZE } from '../utils/Constants';

export class CanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private tileRenderer: TileRenderer;
  private gridRenderer: GridRender;
  private hoveredTile: { row: number; col: number } | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.tileRenderer = new TileRenderer(this.ctx, TILE_SIZE, GRID_PADDING);
    this.gridRenderer = new GridRender(this.ctx, 0, CANVAS_SIZE);

    this.setupCanvas();
  }

  private setupCanvas(): void {
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = CANVAS_SIZE * dpr;
    this.canvas.height = CANVAS_SIZE * dpr;
    this.canvas.style.width = `${CANVAS_SIZE}px`;
    this.canvas.style.height = `${CANVAS_SIZE}px`;
    this.ctx.scale(dpr, dpr);
  }

  render(grid: Grid, showPaths: boolean = false): void {
    const gridSize = grid.size;
    this.gridRenderer = new GridRender(this.ctx, gridSize, CANVAS_SIZE);

    this.clearCanvas();
    this.gridRenderer.renderBackground();
    this.gridRenderer.renderGridLines(TILE_SIZE, GRID_PADDING);

    for (let row = 0; row < gridSize; row++) {
      for (let col = 0; col < gridSize; col++) {
        const tile = grid.getTile(row, col);
        if (tile) {
          const isHovered = !!(
            this.hoveredTile &&
            this.hoveredTile.row === row &&
            this.hoveredTile.col === col
          );

          const x = col * TILE_SIZE + GRID_PADDING;
          const y = row * TILE_SIZE + GRID_PADDING;

          this.tileRenderer.render(tile, x, y, isHovered);
        }
      }
    }

    if (showPaths) {
      const paths = grid.findAllPaths();
      for (const path of paths) {
        const color = path.positions.length > 0 ? grid.getTile(path.positions[0].row, path.positions[0].col)?.color || '#f39c12' : '#f39c12';
        this.tileRenderer.renderHighlightPath(
          path.positions,
          TILE_SIZE,
          GRID_PADDING,
          color
        );
      }
    }
  }

  private clearCanvas(): void {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  getTileAtPosition(x: number, y: number): { row: number; col: number } | null {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;

    const canvasX = (x - rect.left) * scaleX / (window.devicePixelRatio || 1);
    const canvasY = (y - rect.top) * scaleY / (window.devicePixelRatio || 1);

    const col = Math.floor((canvasX - GRID_PADDING) / TILE_SIZE);
    const row = Math.floor((canvasY - GRID_PADDING) / TILE_SIZE);

    const gridSize = Math.floor((this.canvas.height / (window.devicePixelRatio || 1) - GRID_PADDING * 2) / TILE_SIZE);

    if (row >= 0 && row < gridSize && col >= 0 && col < gridSize) {
      return { row, col };
    }

    return null;
  }

  setHoveredTile(row: number | null, col: number | null): void {
    this.hoveredTile = (row !== null && col !== null) ? { row, col } : null;
  }

  getCanvasSize(): { width: number; height: number } {
    return { width: this.canvas.width, height: this.canvas.height };
  }
}
