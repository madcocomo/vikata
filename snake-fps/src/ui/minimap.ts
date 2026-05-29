import type { Direction, GridSize, SnakeGameState } from '../game/core/types';

export class Minimap {
  private readonly context: CanvasRenderingContext2D;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly gridSize: GridSize,
  ) {
    const context = canvas.getContext('2d');

    if (!context) {
      throw new Error('Unable to create minimap context.');
    }

    this.context = context;
  }

  render(gameState: SnakeGameState): void {
    const cellSize = this.canvas.width / this.gridSize.width;
    this.clear();
    this.drawArenaFrame();
    this.drawFood(gameState.food, cellSize);
    this.drawSnake(gameState, cellSize);
  }

  private clear(): void {
    this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.context.fillStyle = '#07101d';
    this.context.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  private drawArenaFrame(): void {
    this.context.strokeStyle = '#3b62ff';
    this.context.lineWidth = 3;
    this.context.strokeRect(1.5, 1.5, this.canvas.width - 3, this.canvas.height - 3);
  }

  private drawFood(
    food: SnakeGameState['food'],
    cellSize: number,
  ): void {
    if (!food) {
      return;
    }

    const center = toCanvasPoint(food.x, food.y, cellSize);
    this.context.fillStyle = '#ffbf52';
    this.context.beginPath();
    this.context.arc(center.x, center.y, cellSize * 0.26, 0, Math.PI * 2);
    this.context.fill();
  }

  private drawSnake(gameState: SnakeGameState, cellSize: number): void {
    gameState.snake.slice(1).forEach((segment) => {
      this.context.fillStyle = '#1690ff';
      this.context.fillRect(
        segment.x * cellSize + cellSize * 0.2,
        segment.y * cellSize + cellSize * 0.2,
        cellSize * 0.6,
        cellSize * 0.6,
      );
    });

    const head = gameState.snake[0];

    if (head) {
      drawHeadArrow(this.context, head.x, head.y, gameState.direction, cellSize);
    }
  }
}

function drawHeadArrow(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  direction: Direction,
  cellSize: number,
): void {
  const center = toCanvasPoint(x, y, cellSize);
  const size = cellSize * 0.34;
  const points = getArrowPoints(direction, center.x, center.y, size);

  context.fillStyle = '#8df6ff';
  context.beginPath();
  context.moveTo(points[0].x, points[0].y);
  context.lineTo(points[1].x, points[1].y);
  context.lineTo(points[2].x, points[2].y);
  context.closePath();
  context.fill();
}

function getArrowPoints(
  direction: Direction,
  centerX: number,
  centerY: number,
  size: number,
): Array<{ x: number; y: number }> {
  switch (direction) {
    case 'north':
      return [
        { x: centerX, y: centerY - size },
        { x: centerX - size, y: centerY + size },
        { x: centerX + size, y: centerY + size },
      ];
    case 'east':
      return [
        { x: centerX + size, y: centerY },
        { x: centerX - size, y: centerY - size },
        { x: centerX - size, y: centerY + size },
      ];
    case 'south':
      return [
        { x: centerX, y: centerY + size },
        { x: centerX - size, y: centerY - size },
        { x: centerX + size, y: centerY - size },
      ];
    case 'west':
      return [
        { x: centerX - size, y: centerY },
        { x: centerX + size, y: centerY - size },
        { x: centerX + size, y: centerY + size },
      ];
  }
}

function toCanvasPoint(x: number, y: number, cellSize: number): { x: number; y: number } {
  return {
    x: x * cellSize + cellSize / 2,
    y: y * cellSize + cellSize / 2,
  };
}
