import type {
  LocalRadarPoint,
  MinimapCell,
  MinimapEdge,
  MinimapSnapshot,
} from '../game/core/perception';

const HEAD_ANCHOR_RATIO = 0.68;
const SIDE_PADDING = 18;
const TOP_PADDING = 16;
const BOTTOM_PADDING = 18;

interface MinimapLayout {
  anchorX: number;
  anchorY: number;
  cellSize: number;
}

export class Minimap {
  private readonly context: CanvasRenderingContext2D;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');

    if (!context) {
      throw new Error('Unable to create minimap context.');
    }

    this.context = context;
  }

  render(snapshot: MinimapSnapshot): void {
    const layout = createLayout(this.canvas, snapshot.window);
    this.clear();
    this.drawVisibleCells(snapshot.cells, layout);
    this.drawBoundaryHints(snapshot.cells, layout);
    this.drawSnakeBody(snapshot.body, layout);
    this.drawFood(snapshot.food, layout);
    this.drawHead(layout);
  }

  private clear(): void {
    this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.context.fillStyle = '#07101d';
    this.context.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  private drawVisibleCells(cells: MinimapCell[], layout: MinimapLayout): void {
    const size = layout.cellSize * 0.68;
    this.context.fillStyle = 'rgba(32, 72, 118, 0.22)';

    cells.forEach((cell) => {
      const center = toCanvasPoint(cell.local, layout);
      this.context.fillRect(center.x - size / 2, center.y - size / 2, size, size);
    });
  }

  private drawBoundaryHints(cells: MinimapCell[], layout: MinimapLayout): void {
    this.context.lineWidth = 2.2;
    this.context.strokeStyle = '#5079ff';
    this.context.lineCap = 'round';

    cells.forEach((cell) => {
      cell.edges.forEach((edge) => {
        drawBoundaryEdge(this.context, cell.local, edge, layout);
      });
    });
  }

  private drawSnakeBody(body: LocalRadarPoint[], layout: MinimapLayout): void {
    const size = layout.cellSize * 0.5;
    this.context.fillStyle = '#1690ff';

    body.forEach((segment) => {
      const center = toCanvasPoint(segment, layout);
      this.context.fillRect(center.x - size / 2, center.y - size / 2, size, size);
    });
  }

  private drawFood(food: LocalRadarPoint | null, layout: MinimapLayout): void {
    if (!food) {
      return;
    }

    const center = toCanvasPoint(food, layout);
    this.context.fillStyle = '#ffbf52';
    this.context.beginPath();
    this.context.arc(center.x, center.y, layout.cellSize * 0.22, 0, Math.PI * 2);
    this.context.fill();
  }

  private drawHead(layout: MinimapLayout): void {
    const size = layout.cellSize * 0.34;
    const center = { x: layout.anchorX, y: layout.anchorY };

    this.context.fillStyle = 'rgba(141, 246, 255, 0.18)';
    this.context.beginPath();
    this.context.arc(center.x, center.y, layout.cellSize * 0.45, 0, Math.PI * 2);
    this.context.fill();

    this.context.fillStyle = '#8df6ff';
    this.context.beginPath();
    this.context.moveTo(center.x, center.y - size);
    this.context.lineTo(center.x - size * 0.92, center.y + size);
    this.context.lineTo(center.x + size * 0.92, center.y + size);
    this.context.closePath();
    this.context.fill();
  }
}

function createLayout(
  canvas: HTMLCanvasElement,
  window: MinimapSnapshot['window'],
): MinimapLayout {
  const anchorX = canvas.width / 2;
  const anchorY = canvas.height * HEAD_ANCHOR_RATIO;
  const horizontalCellSize =
    (canvas.width - SIDE_PADDING * 2) / (window.side * 2 + 1.4);
  const forwardCellSize = (anchorY - TOP_PADDING) / (window.forward + 0.8);
  const rearCellSize =
    (canvas.height - anchorY - BOTTOM_PADDING) / (Math.max(window.rear, 0.5) + 1.2);

  return {
    anchorX,
    anchorY,
    cellSize: Math.max(10, Math.min(horizontalCellSize, forwardCellSize, rearCellSize)),
  };
}

function toCanvasPoint(
  point: LocalRadarPoint,
  layout: MinimapLayout,
): { x: number; y: number } {
  return {
    x: layout.anchorX + point.right * layout.cellSize,
    y: layout.anchorY - point.forward * layout.cellSize,
  };
}

function drawBoundaryEdge(
  context: CanvasRenderingContext2D,
  point: LocalRadarPoint,
  edge: MinimapEdge,
  layout: MinimapLayout,
): void {
  const center = toCanvasPoint(point, layout);
  const halfSize = layout.cellSize * 0.42;

  context.beginPath();

  switch (edge) {
    case 'front':
      context.moveTo(center.x - halfSize, center.y - halfSize);
      context.lineTo(center.x + halfSize, center.y - halfSize);
      break;
    case 'right':
      context.moveTo(center.x + halfSize, center.y - halfSize);
      context.lineTo(center.x + halfSize, center.y + halfSize);
      break;
    case 'rear':
      context.moveTo(center.x - halfSize, center.y + halfSize);
      context.lineTo(center.x + halfSize, center.y + halfSize);
      break;
    case 'left':
      context.moveTo(center.x - halfSize, center.y - halfSize);
      context.lineTo(center.x - halfSize, center.y + halfSize);
      break;
  }

  context.stroke();
}
