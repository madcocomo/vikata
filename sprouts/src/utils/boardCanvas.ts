import type { Point } from '@/core/models'

interface Size {
  width: number
  height: number
}

interface Rect extends Size {
  left: number
  top: number
}

export function computeCanvasBox(options: {
  containerWidth: number
  boardWidth: number
  boardHeight: number
  maxWidth?: number
  horizontalInset?: number
}): Size {
  const { containerWidth, boardWidth, boardHeight, maxWidth = boardWidth, horizontalInset = 4 } = options
  const width = Math.min(Math.max(1, containerWidth - horizontalInset), maxWidth)
  const height = Math.floor(width * boardHeight / boardWidth)
  return { width: Math.floor(width), height }
}

export function mapElementPointToBoard(point: Point, css: Size, board: Size): Point {
  return {
    x: clamp((point.x / Math.max(1, css.width)) * board.width, 0, board.width),
    y: clamp((point.y / Math.max(1, css.height)) * board.height, 0, board.height)
  }
}

export function mapClientPointToBoard(point: Point, rect: Rect, board: Size): Point {
  return {
    x: clamp(((point.x - rect.left) / Math.max(1, rect.width)) * board.width, 0, board.width),
    y: clamp(((point.y - rect.top) / Math.max(1, rect.height)) * board.height, 0, board.height)
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}
