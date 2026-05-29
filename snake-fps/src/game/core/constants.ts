import type { GridPosition, GridSize, SpeedCurve } from './types';

export const DEFAULT_GRID_SIZE: GridSize = {
  width: 17,
  height: 17,
};

export const DEFAULT_INITIAL_DIRECTION = 'north' as const;
export const DEFAULT_POINTS_PER_FOOD = 10;
export const DEFAULT_TURN_BUFFER_SIZE = 2;

export const DEFAULT_INITIAL_SNAKE: GridPosition[] = [
  { x: 8, y: 10 },
  { x: 8, y: 11 },
  { x: 8, y: 12 },
  { x: 8, y: 13 },
];

export const DEFAULT_SPEED_CURVE: SpeedCurve = {
  initialTickMs: 320,
  minTickMs: 120,
  stepMs: 20,
  foodsPerStep: 3,
};

export const START_FEEDBACK_MS = 260;
export const EAT_FEEDBACK_MS = 220;
export const SPEED_FEEDBACK_MS = 320;
export const CRASH_FEEDBACK_MS = 640;
