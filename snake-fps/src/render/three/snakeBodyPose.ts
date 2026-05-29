import type { RenderPoint } from './animation';

const BODY_OVERLAP = 0.18;
const MIN_LENGTH_SCALE = 1.04;
const MAX_LENGTH_SCALE = 1.24;

export interface SnakeBodyPose {
  center: RenderPoint;
  headingAngle: number;
  lengthScale: number;
}

export function getSnakeBodyPose(
  front: RenderPoint,
  segment: RenderPoint,
): SnakeBodyPose {
  const dx = front.x - segment.x;
  const dy = front.y - segment.y;
  const distance = Math.hypot(dx, dy);

  return {
    center: {
      x: (front.x + segment.x) / 2,
      y: (front.y + segment.y) / 2,
    },
    headingAngle: distance <= 1e-4 ? 0 : Math.atan2(dx, dy),
    lengthScale: clamp(distance + BODY_OVERLAP, MIN_LENGTH_SCALE, MAX_LENGTH_SCALE),
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
